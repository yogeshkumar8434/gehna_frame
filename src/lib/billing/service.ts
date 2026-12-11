import "server-only";
import { ObjectId } from "mongodb";
import {
  ensureIndexes,
  payments,
  razorpayPlans,
  subscriptions,
  webhookEvents,
  type PaymentDoc,
  type SubscriptionDoc,
  type SubscriptionStatus,
} from "@/lib/db/collections";
import { serverEnv } from "@/lib/env";
import { findPlan, loadBillingConfig, type BillingConfig, type BillingPlan } from "./config";
import { applyCredits, getBalance } from "./credits";
import {
  cancelSubscription as rzpCancel,
  createOrder,
  createPlan,
  createSubscription,
  fetchSubscription,
  verifyOrderPayment,
  verifySubscriptionPayment,
  verifyWebhook,
  type RazorpayCredentials,
  type RazorpaySubscription,
} from "./razorpay";
import { logger } from "@/lib/logger";
import { captureServerEvent } from "@/lib/posthog/server";

export type BillingErrorCode =
  | "trial_used"
  | "not_configured"
  | "invalid_plan"
  | "already_subscribed"
  | "not_found"
  | "invalid_signature"
  | "provider_error";

/** Errors with a message that is safe to show to the user. */
export class BillingError extends Error {
  constructor(
    readonly code: BillingErrorCode,
    message: string,
    readonly httpStatus: number,
  ) {
    super(message);
    this.name = "BillingError";
  }
}

/** Statuses during which a subscription still counts as the user's plan. */
const LIVE_STATUSES: SubscriptionStatus[] = ["authenticated", "active", "pending", "halted", "paused"];

function credentials(): RazorpayCredentials & { webhookSecret?: string } {
  const env = serverEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new BillingError("not_configured", "Payments are not available yet. Please try again later.", 503);
  }
  return { keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET, webhookSecret: env.RAZORPAY_WEBHOOK_SECRET };
}

const paise = (inr: number) => Math.round(inr * 100);
const oid = (id: string) => new ObjectId(id);

/* ---------------------------------------------------------------- Summary */

export type SubscriptionSummary = {
  planId: string;
  planName: string;
  status: SubscriptionStatus;
  creditsPerMonth: number;
  priceInr: number;
  currentEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

export async function currentSubscription(userId: string): Promise<SubscriptionDoc | null> {
  await ensureIndexes();
  return subscriptions().findOne({ userId: oid(userId), status: { $in: LIVE_STATUSES } }, { sort: { createdAt: -1 } });
}

export function summariseSubscription(sub: SubscriptionDoc | null, config: BillingConfig): SubscriptionSummary | null {
  if (!sub) return null;
  return {
    planId: sub.planId,
    planName: findPlan(config, sub.planId)?.name ?? sub.planId,
    status: sub.status,
    creditsPerMonth: sub.creditsPerMonth,
    priceInr: sub.amountPaise / 100,
    currentEnd: sub.currentEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
  };
}

export type BillingSummary = {
  balance: number;
  lowCreditThreshold: number;
  creditsPerImage: number;
  subscription: SubscriptionSummary | null;
  /** True while this account can still buy the one-time trial pack. */
  trialAvailable: boolean;
};

export async function getBillingSummary(userId: string): Promise<BillingSummary> {
  const config = loadBillingConfig();
  const [balance, sub, trialAvailable] = await Promise.all([getBalance(userId), currentSubscription(userId), isTrialAvailable(userId)]);
  return {
    balance,
    lowCreditThreshold: config.lowCreditThreshold,
    creditsPerImage: config.creditsPerImage,
    subscription: summariseSubscription(sub, config),
    trialAvailable,
  };
}

/**
 * The trial pack is for first-time buyers only: once per account, and not
 * after any earlier paid purchase (top-up or plan).
 */
export async function isTrialAvailable(userId: string): Promise<boolean> {
  if (!loadBillingConfig().trial.enabled) return false;
  const paid = await payments().findOne({ userId: oid(userId), status: "paid" }, { projection: { _id: 1 } });
  return !paid;
}

/* -------------------------------------------------------------- Checkout */

type Customer = { userId: string; email: string; name?: string | null };

export type CheckoutSession = {
  keyId: string;
  name: string;
  description: string;
  prefill: { email: string; name?: string };
} & ({ kind: "topup"; orderId: string; amountPaise: number; currency: "INR" } | { kind: "subscription"; subscriptionId: string });

/**
 * Start a one-time purchase: the regular top-up, or the once-per-account trial
 * pack. The price comes from server config, never from the client.
 */
export async function startTopUp(customer: Customer, pack: "topup" | "trial" = "topup"): Promise<CheckoutSession> {
  const creds = credentials();
  const config = loadBillingConfig();
  if (pack === "trial" && !(await isTrialAvailable(customer.userId))) {
    throw new BillingError("trial_used", "The trial pack is for first purchases only. Choose a plan or a top-up instead.", 409);
  }
  const topUp = pack === "trial" ? config.trial : config.topUp;
  await ensureIndexes();
  const amountPaise = paise(topUp.priceInr);
  const order = await createOrder(creds, {
    amountPaise,
    receipt: `${pack}_${new ObjectId().toHexString()}`,
    notes: { userId: customer.userId, kind: "topup", pack, credits: String(topUp.credits) },
  }).catch(providerError);

  const now = new Date();
  await payments().insertOne({
    _id: new ObjectId(),
    userId: oid(customer.userId),
    kind: "topup",
    razorpayOrderId: order.id,
    razorpaySubscriptionId: null,
    planId: null,
    pack,
    amountPaise,
    credits: topUp.credits,
    status: "created",
    razorpayPaymentId: null,
    createdAt: now,
    updatedAt: now,
  });

  return {
    kind: "topup",
    keyId: creds.keyId,
    orderId: order.id,
    amountPaise,
    currency: "INR",
    name: "GehnaFrame",
    description: pack === "trial" ? `Trial pack · ${topUp.credits} photos` : `${topUp.credits} image credits`,
    prefill: { email: customer.email, ...(customer.name ? { name: customer.name } : {}) },
  };
}

/** Find (or create once) the Razorpay plan matching this plan's current price and credits. */
async function razorpayPlanFor(creds: RazorpayCredentials, plan: BillingPlan): Promise<string> {
  const key = `${plan.id}:${paise(plan.priceInr)}:${plan.creditsPerMonth}`;
  const existing = await razorpayPlans().findOne({ _id: key });
  if (existing) return existing.razorpayPlanId;
  const created = await createPlan(creds, {
    name: `GehnaFrame ${plan.name}`,
    amountPaise: paise(plan.priceInr),
    description: `${plan.creditsPerMonth} image credits per month`,
  }).catch(providerError);
  // If two requests raced, keep whichever was stored first.
  await razorpayPlans()
    .insertOne({ _id: key, razorpayPlanId: created.id, createdAt: new Date() })
    .catch(() => undefined);
  return (await razorpayPlans().findOne({ _id: key }))!.razorpayPlanId;
}

export async function startSubscription(customer: Customer, planId: unknown): Promise<CheckoutSession> {
  const creds = credentials();
  const config = loadBillingConfig();
  const plan = findPlan(config, planId);
  if (!plan) throw new BillingError("invalid_plan", "Please choose a valid plan.", 400);

  const live = await currentSubscription(customer.userId);
  if (live) {
    throw new BillingError(
      "already_subscribed",
      live.cancelAtPeriodEnd
        ? "Your current plan is ending. You can choose a new plan once it has ended."
        : "You already have a plan. Cancel it first to switch to another plan.",
      409,
    );
  }

  const razorpayPlanId = await razorpayPlanFor(creds, plan);
  const sub = await createSubscription(creds, {
    planId: razorpayPlanId,
    notes: { userId: customer.userId, planId: plan.id },
  }).catch(providerError);

  const now = new Date();
  await subscriptions().insertOne({
    _id: new ObjectId(),
    userId: oid(customer.userId),
    planId: plan.id,
    creditsPerMonth: plan.creditsPerMonth,
    amountPaise: paise(plan.priceInr),
    razorpaySubscriptionId: sub.id,
    razorpayPlanId,
    status: "created",
    currentEnd: null,
    cancelAtPeriodEnd: false,
    createdAt: now,
    updatedAt: now,
  });

  return {
    kind: "subscription",
    keyId: creds.keyId,
    subscriptionId: sub.id,
    name: "GehnaFrame",
    description: `${plan.name} · ${plan.creditsPerMonth} credits / month`,
    prefill: { email: customer.email, ...(customer.name ? { name: customer.name } : {}) },
  };
}

/* ----------------------------------------------------------- Fulfilment */

/** Credit a paid top-up exactly once (checkout callback and webhook may both arrive). */
async function fulfilTopUp(payment: PaymentDoc, paymentId: string, source: "checkout" | "webhook") {
  const result = await applyCredits({
    userId: payment.userId.toHexString(),
    amount: payment.credits,
    reason: "purchase",
    idempotencyKey: `razorpay:payment:${paymentId}`,
    externalRef: paymentId,
    note: payment.pack === "trial" ? `Trial pack · ${payment.credits} credits` : `Top-up · ${payment.credits} credits`,
  });
  await payments().updateOne(
    { _id: payment._id },
    { $set: { status: "paid", razorpayPaymentId: paymentId, updatedAt: new Date() } },
  );
  // Analytics: once per payment (the checkout callback and webhook may both arrive).
  if (result.applied) {
    captureServerEvent(payment.userId.toHexString(), "purchase_completed", {
      kind: payment.pack === "trial" ? "trial" : "topup",
      amount_inr: payment.amountPaise / 100,
      credits: payment.credits,
      source,
    });
  }
  return result;
}

/** Credit one paid month of a subscription exactly once. */
async function fulfilSubscriptionPayment(sub: SubscriptionDoc, paymentId: string, source: "checkout" | "renewal") {
  const config = loadBillingConfig();
  const planName = findPlan(config, sub.planId)?.name ?? sub.planId;
  const result = await applyCredits({
    userId: sub.userId.toHexString(),
    amount: sub.creditsPerMonth,
    reason: "subscription",
    idempotencyKey: `razorpay:payment:${paymentId}`,
    externalRef: paymentId,
    note: `${planName} plan · monthly credits`,
  });
  if (result.applied) {
    captureServerEvent(sub.userId.toHexString(), "purchase_completed", {
      kind: "subscription",
      plan: sub.planId,
      amount_inr: sub.amountPaise / 100,
      credits: sub.creditsPerMonth,
      source,
    });
  }
  return result;
}

async function syncSubscription(remote: RazorpaySubscription) {
  const status = remote.status as SubscriptionStatus;
  await subscriptions().updateOne(
    { razorpaySubscriptionId: remote.id },
    {
      $set: {
        status,
        currentEnd: remote.current_end ? new Date(remote.current_end * 1000) : null,
        updatedAt: new Date(),
        ...(status === "cancelled" || status === "completed" || status === "expired" ? { cancelAtPeriodEnd: false } : {}),
      },
    },
  );
}

/** Called by the browser after Razorpay Checkout succeeds. Ids come from our records, not the client. */
export async function confirmTopUp(userId: string, input: { orderId: unknown; paymentId: unknown; signature: unknown }) {
  const { keySecret } = credentials();
  if (typeof input.orderId !== "string" || typeof input.paymentId !== "string") {
    throw new BillingError("invalid_signature", "We couldn't confirm that payment.", 400);
  }
  const payment = await payments().findOne({ razorpayOrderId: input.orderId, userId: oid(userId), kind: "topup" });
  if (!payment) throw new BillingError("not_found", "We couldn't find that payment.", 404);
  if (!verifyOrderPayment(keySecret, payment.razorpayOrderId!, input.paymentId, input.signature)) {
    throw new BillingError("invalid_signature", "We couldn't confirm that payment.", 400);
  }
  return fulfilTopUp(payment, input.paymentId, "checkout");
}

export async function confirmSubscription(userId: string, input: { subscriptionId: unknown; paymentId: unknown; signature: unknown }) {
  const creds = credentials();
  if (typeof input.subscriptionId !== "string" || typeof input.paymentId !== "string") {
    throw new BillingError("invalid_signature", "We couldn't confirm that payment.", 400);
  }
  const sub = await subscriptions().findOne({ razorpaySubscriptionId: input.subscriptionId, userId: oid(userId) });
  if (!sub) throw new BillingError("not_found", "We couldn't find that subscription.", 404);
  if (!verifySubscriptionPayment(creds.keySecret, sub.razorpaySubscriptionId, input.paymentId, input.signature)) {
    throw new BillingError("invalid_signature", "We couldn't confirm that payment.", 400);
  }
  const result = await fulfilSubscriptionPayment(sub, input.paymentId, "checkout");
  // Best effort: the webhook keeps status in sync too.
  await fetchSubscription(creds, sub.razorpaySubscriptionId)
    .then(syncSubscription)
    .catch(() => subscriptions().updateOne({ _id: sub._id }, { $set: { status: "active", updatedAt: new Date() } }));
  return result;
}

export async function cancelMySubscription(userId: string) {
  const creds = credentials();
  const sub = await currentSubscription(userId);
  if (!sub) throw new BillingError("not_found", "You don't have an active plan.", 404);
  // Cancelling "at cycle end" only works while a paid cycle is running.
  const atCycleEnd = sub.status === "active";
  const remote = await rzpCancel(creds, sub.razorpaySubscriptionId, atCycleEnd).catch(providerError);
  await syncSubscription(remote);
  if (atCycleEnd) {
    await subscriptions().updateOne({ _id: sub._id }, { $set: { cancelAtPeriodEnd: true, updatedAt: new Date() } });
  }
}

/* -------------------------------------------------------------- Webhook */

type WebhookPayload = {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string | null; status?: string } };
    subscription?: { entity?: RazorpaySubscription };
  };
};

/**
 * Verify and process a Razorpay webhook. Events can arrive more than once and
 * out of order: every effect is idempotent (ledger keys) or a status sync.
 */
export async function handleWebhook(rawBody: string, signature: string | null, eventId: string | null) {
  const { webhookSecret } = credentials();
  if (!webhookSecret) throw new BillingError("not_configured", "Webhook secret is not configured.", 503);
  if (!verifyWebhook(webhookSecret, rawBody, signature)) {
    throw new BillingError("invalid_signature", "Invalid webhook signature.", 400);
  }
  const body = JSON.parse(rawBody) as WebhookPayload;
  const event = body.event ?? "unknown";

  await ensureIndexes();
  if (eventId) {
    const inserted = await webhookEvents()
      .insertOne({ _id: eventId, event, receivedAt: new Date() })
      .then(() => true)
      .catch(() => false);
    if (!inserted) return { event, duplicate: true };
  }

  try {
    const payment = body.payload?.payment?.entity;
    const remoteSub = body.payload?.subscription?.entity;

    if ((event === "order.paid" || event === "payment.captured") && payment?.id && payment.order_id) {
      const record = await payments().findOne({ razorpayOrderId: payment.order_id, kind: "topup" });
      if (record) await fulfilTopUp(record, payment.id, "webhook");
    }

    if (remoteSub?.id) {
      const sub = await subscriptions().findOne({ razorpaySubscriptionId: remoteSub.id });
      if (sub) {
        if (event === "subscription.charged" && payment?.id) await fulfilSubscriptionPayment(sub, payment.id, "renewal");
        if (event.startsWith("subscription.")) await syncSubscription(remoteSub);
      }
    }
    return { event, duplicate: false };
  } catch (error) {
    // Let Razorpay retry: forget the event id so the retry isn't skipped.
    if (eventId) await webhookEvents().deleteOne({ _id: eventId }).catch(() => undefined);
    throw error;
  }
}

function providerError(error: unknown): never {
  logger.error("billing", "Razorpay request failed", error, { component_detail: "razorpay" });
  throw new BillingError("provider_error", "The payment service is unavailable right now. Please try again.", 502);
}
