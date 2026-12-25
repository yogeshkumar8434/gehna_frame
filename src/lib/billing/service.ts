import "server-only";
import { getBusinessProfile } from "@/lib/profile/service";
import { ObjectId } from "mongodb";
import {
  ensureIndexes,
  freeCreditGrants,
  payments,
  subscriptions,
  webhookEvents,
  type PaymentDoc,
  type SubscriptionDoc,
  type SubscriptionStatus,
} from "@/lib/db/collections";
import { isRazorpayConfigured, serverEnv } from "@/lib/env";
import { amountMatches } from "./amounts";
import { findPlan, loadBillingConfig, type BillingConfig } from "./config";
import { packLabel, resolvePack, type PurchaseRequest } from "./packs";
import { applyCredits, getCreditState } from "./credits";
import { grantKeyForEmail } from "./free-credits";
import { freeCreditsInfo } from "./signup-credits";
import { users } from "@/lib/db/users";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { recordInvoiceSafely } from "./invoices";
import {
  cancelSubscription as rzpCancel,
  capturePayment,
  createOrder,
  fetchOrderPayments,
  fetchPayment,
  fetchSubscriptionInvoices,
  fetchSubscription,
  verifyOrderPayment,
  verifySubscriptionPayment,
  verifyWebhook,
  type RazorpayCredentials,
  type RazorpaySubscription,
} from "./razorpay";
import { logger } from "@/lib/logger";
import { captureServerEvent } from "@/lib/posthog/server";

/**
 * Billing model: every purchase is a one-time credit pack (a Razorpay order):
 * the trial pack (first purchase only) or a Starter / Growth / Brand / Studio
 * pack. Credits never expire. Monthly subscriptions are no longer sold; the
 * subscription code below stays only for members who subscribed before the
 * switch: their renewals are still credited (webhook + recovery), and they can
 * cancel from Credits & packs. The retired 10-credit top-up is not sold
 * either, but orders created before the switch still settle.
 */

/** Stable codes: the browser shows its own (translated) text for each. */
export type BillingErrorCode =
  | "trial_used"
  | "not_configured"
  | "invalid_plan"
  | "no_longer_offered"
  | "not_found"
  | "invalid_signature"
  | "payment_incomplete"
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
  return {
    keyId: env.RAZORPAY_KEY_ID,
    keySecret: env.RAZORPAY_KEY_SECRET,
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET,
    // Tests only: both must be set to talk to a local fake Razorpay.
    ...(env.RAZORPAY_API_BASE && process.env.GF_ALLOW_FAKE_RAZORPAY === "1" ? { apiBase: env.RAZORPAY_API_BASE } : {}),
  };
}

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
  /** True while this account can still buy the one-time trial pack (and the "pause-trial-pack" flag is off). */
  trialAvailable: boolean;
  /**
   * Free sign-up credits: how many were granted and how many of `balance` are
   * still free (watermarked). Null when this account never got any.
   */
  freeCredits: { granted: number; left: number } | null;
};

export async function getBillingSummary(userId: string): Promise<BillingSummary> {
  const config = loadBillingConfig();
  const [state, sub, trialAvailable, free] = await Promise.all([
    getCreditState(userId),
    currentSubscription(userId),
    isTrialAvailable(userId),
    freeCreditsInfo(userId),
  ]);
  return {
    balance: state.balance,
    freeCredits: free ? { granted: free.granted, left: state.freeBalance } : null,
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
  // Remote stop switch in PostHog; also refuses trial checkouts while on.
  if (await getServerFlag("pause-trial-pack", userId)) return false;
  const [paid, plan, emailUsed] = await Promise.all([
    payments().findOne({ userId: oid(userId), status: "paid" }, { projection: { _id: 1 } }),
    // Plans don't create payment records: any plan that got past checkout counts too.
    subscriptions().findOne({ userId: oid(userId), status: { $ne: "created" } }, { projection: { _id: 1 } }),
    trialUsedByEmail(userId),
  ]);
  return !paid && !plan && !emailUsed;
}

/** `free_credit_grants` key of a trial bought with this account's email address (Gmail dots and "+tags" ignored). */
async function trialClaimKey(userId: ObjectId): Promise<string | null> {
  const user = await users().findOne({ _id: userId }, { projection: { email: 1 } });
  const key = user && grantKeyForEmail(user.email);
  return key ? `trial:${key}` : null;
}

/** True when another account with the same email address already bought the trial. */
async function trialUsedByEmail(userId: string): Promise<boolean> {
  const key = await trialClaimKey(oid(userId));
  return !!key && !!(await freeCreditGrants().findOne({ _id: key }, { projection: { _id: 1 } }));
}

/** Remember that this email address had its trial. Never throws: the customer has paid and must get their credits. */
async function claimTrial(payment: PaymentDoc) {
  try {
    const key = await trialClaimKey(payment.userId);
    if (!key) return;
    await freeCreditGrants().updateOne(
      { _id: key },
      { $setOnInsert: { userId: payment.userId, credits: payment.credits, createdAt: new Date() } },
      { upsert: true },
    );
  } catch (error) {
    logger.error("billing", "could not record the trial claim", error);
  }
}

/**
 * This customer's unpaid trial order at the current price, if any. Reusing it
 * matters: a Razorpay order can only be paid once, so opening checkout many
 * times can't turn into many ₹1 trials.
 */
async function openTrialOrder(userId: string, amountPaise: number, credits: number): Promise<string | null> {
  const open = await payments().findOne(
    { userId: oid(userId), pack: "trial", status: "created", amountPaise, credits, razorpayOrderId: { $type: "string" } },
    { sort: { createdAt: -1 } },
  );
  if (!open) return null;
  const state = await settleTopUpOrder(open, "checkout");
  if (state === "paid") {
    throw new BillingError("trial_used", "Your trial pack is already paid for and its credits are in your account.", 409);
  }
  return state === "pending" ? open.razorpayOrderId : null;
}

/* -------------------------------------------------------------- Checkout */

type Customer = { userId: string; email: string; name?: string | null };

export type CheckoutSession = {
  keyId: string;
  name: string;
  description: string;
  prefill: { email: string; name?: string; contact?: string };
} & ({ kind: "topup"; orderId: string; amountPaise: number; currency: "INR" } | { kind: "subscription"; subscriptionId: string });

/**
 * Start a one-time purchase: the trial pack (once per account, first purchase
 * only) or a credit pack. Creates a Razorpay order for the exact price in
 * server config; the client never sends an amount.
 */
export async function startPurchase(customer: Customer, request: PurchaseRequest): Promise<CheckoutSession> {
  const creds = credentials();
  const contact = (await getBusinessProfile(customer.userId).catch(() => null))?.mobile;
  const config = loadBillingConfig();
  const resolved = resolvePack(config, request);
  if (resolved === "trial_disabled") {
    throw new BillingError("trial_used", "The trial pack isn't available. Choose a credit pack instead.", 409);
  }
  if (typeof resolved === "string") throw new BillingError("invalid_plan", "Please choose a valid credit pack.", 400);
  if (resolved.pack === "trial" && !(await isTrialAvailable(customer.userId))) {
    throw new BillingError("trial_used", "The trial pack is for first purchases only. Choose a credit pack instead.", 409);
  }
  await ensureIndexes();
  const { pack, planId, pricePaise: amountPaise, credits } = resolved;
  let orderId = pack === "trial" ? await openTrialOrder(customer.userId, amountPaise, credits) : null;
  if (!orderId) {
    const order = await createOrder(creds, {
      amountPaise,
      receipt: `${pack}_${new ObjectId().toHexString()}`,
      notes: { userId: customer.userId, kind: "topup", pack, credits: String(credits), ...(planId ? { planId } : {}) },
    }).catch(providerError);
    orderId = order.id;

    const now = new Date();
    await payments().insertOne({
      _id: new ObjectId(),
      userId: oid(customer.userId),
      kind: "topup",
      razorpayOrderId: orderId,
      razorpaySubscriptionId: null,
      planId,
      pack,
      amountPaise,
      credits,
      status: "created",
      razorpayPaymentId: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    kind: "topup",
    keyId: creds.keyId,
    orderId,
    amountPaise,
    currency: "INR",
    name: "GehnaFrame",
    description: `${packLabel(config, { pack, planId }, `${credits} photo credits`)} (one-time)`,
    // The customer's own mobile from their shop profile, so Razorpay never shows a number remembered from someone else's session.
    prefill: { email: customer.email, ...(customer.name ? { name: customer.name } : {}), ...(contact ? { contact } : {}) },
  };
}

/* ----------------------------------------------------------- Fulfilment */

/** "Trial pack · 3 photo credits", "Growth pack · 65 photo credits", "Credit top-up · 10 photo credits" (legacy). */
function topUpLabel(payment: Pick<PaymentDoc, "pack" | "planId">, amount: string): string {
  return packLabel(loadBillingConfig(), payment, amount);
}

/**
 * Legacy (subscribers from before packs). After a new plan's payment succeeds, older plans still renewing are told to
 * stop at the end of their paid month (or straight away if no month is
 * running). Credits already given stay. Never throws: logged and alerted.
 */
async function retireOlderSubscriptions(current: SubscriptionDoc) {
  try {
    const older = await subscriptions()
      .find({ userId: current.userId, _id: { $ne: current._id }, createdAt: { $lt: current.createdAt }, status: { $in: LIVE_STATUSES }, cancelAtPeriodEnd: false })
      .toArray();
    if (older.length === 0) return;
    const creds = credentials();
    for (const sub of older) {
      const atCycleEnd = sub.status === "active";
      const remote = await rzpCancel(creds, sub.razorpaySubscriptionId, atCycleEnd).catch(providerError);
      await syncSubscription(remote);
      if (atCycleEnd) await subscriptions().updateOne({ _id: sub._id }, { $set: { cancelAtPeriodEnd: true, updatedAt: new Date() } });
      logger.info("billing", `plan switch: ${sub.planId} → ${current.planId}, old plan stops renewing`);
    }
  } catch (error) {
    logger.error("billing", "could not stop the previous plan after a plan switch", error);
  }
}


/** Credit a paid one-time order (trial, pack, or legacy top-up) exactly once (checkout callback and webhook may both arrive). */
async function fulfilTopUp(payment: PaymentDoc, paymentId: string, source: "checkout" | "webhook") {
  const result = await applyCredits({
    userId: payment.userId.toHexString(),
    amount: payment.credits,
    reason: "purchase",
    idempotencyKey: `razorpay:payment:${paymentId}`,
    externalRef: paymentId,
    note: topUpLabel(payment, `${payment.credits} credits`),
  });
  await payments().updateOne(
    { _id: payment._id },
    { $set: { status: "paid", razorpayPaymentId: paymentId, updatedAt: new Date() } },
  );
  // Idempotent: the checkout callback and the webhook produce one invoice between them.
  const trial = payment.pack === "trial";
  if (trial) await claimTrial(payment);
  await recordInvoiceSafely({
    userId: payment.userId,
    kind: trial ? "trial" : "topup",
    description: topUpLabel(payment, `${payment.credits} photo credits`),
    planId: payment.planId ?? null,
    credits: payment.credits,
    amountPaise: payment.amountPaise,
    razorpayPaymentId: paymentId,
    razorpayOrderId: payment.razorpayOrderId,
    razorpaySubscriptionId: null,
    paidAt: new Date(),
  });
  // Analytics: once per payment (the checkout callback and webhook may both arrive).
  if (result.applied) {
    captureServerEvent(payment.userId.toHexString(), "purchase_completed", {
      kind: payment.pack === "trial" ? "trial" : payment.pack === "plan" ? "pack" : "topup",
      ...(payment.planId ? { plan: payment.planId } : {}),
      amount_inr: payment.amountPaise / 100,
      credits: payment.credits,
      source,
    });
  }
  return result;
}

/** Legacy subscriptions: credit one paid month exactly once (renewals of plans bought before packs). */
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
  await recordInvoiceSafely({
    userId: sub.userId,
    kind: "subscription",
    description: `${planName} plan · 1 month · ${sub.creditsPerMonth} photo credits`,
    planId: sub.planId,
    credits: sub.creditsPerMonth,
    amountPaise: sub.amountPaise,
    razorpayPaymentId: paymentId,
    razorpayOrderId: null,
    razorpaySubscriptionId: sub.razorpaySubscriptionId,
    paidAt: new Date(),
  });
  await retireOlderSubscriptions(sub);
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
  await ensureCaptured(payment, input.paymentId);
  return fulfilTopUp(payment, input.paymentId, "checkout");
}

/**
 * Make sure the money was really taken before adding credits: capture the
 * payment if it is only authorized (accounts without auto-capture), refuse if
 * Razorpay says it failed. If Razorpay can't be reached, the valid signature
 * is proof enough and the credits are added.
 */
async function ensureCaptured(payment: PaymentDoc, paymentId: string) {
  const creds = credentials();
  let remote;
  try {
    remote = await fetchPayment(creds, paymentId);
  } catch (error) {
    logger.warn("billing", `could not double-check payment with Razorpay; trusting the signed checkout response (${error instanceof Error ? error.message : "error"})`);
    return;
  }
  if (remote.order_id && remote.order_id !== payment.razorpayOrderId) {
    throw new BillingError("invalid_signature", "We couldn't confirm that payment.", 400);
  }
  if (!amountMatches(remote, payment.amountPaise, "exact")) {
    logger.error("billing", `checkout payment amount/currency mismatch; credits NOT added (expected ${payment.amountPaise} paise)`);
    throw new BillingError("invalid_signature", "We couldn't confirm that payment.", 400);
  }
  if (remote.status === "captured") return;
  if (remote.status === "authorized") {
    await captureOnce(creds, paymentId, payment.amountPaise);
    return;
  }
  throw new BillingError("payment_incomplete", "That payment didn't complete, so you haven't been charged for it.", 402);
}

/** Capture, tolerating "already captured" (auto-capture or a parallel request got there first). */
async function captureOnce(creds: RazorpayCredentials, paymentId: string, amountPaise: number) {
  try {
    await capturePayment(creds, paymentId, amountPaise);
  } catch (error) {
    const again = await fetchPayment(creds, paymentId).catch(() => null);
    if (again?.status === "captured") return;
    throw providerError(error);
  }
}

/* ------------------------------------------------- Missed-payment recovery */

/**
 * Ask Razorpay what happened to one of our orders and add the credits if any
 * attempt on it was paid. Safe to run any number of times (credits are keyed
 * by payment id). Covers: the browser closing before confirming, a failed
 * attempt followed by a successful retry, and webhooks that never arrived.
 */
export async function settleTopUpOrder(payment: PaymentDoc, source: "checkout" | "webhook" = "webhook"): Promise<"paid" | "pending" | "failed"> {
  if (payment.status === "paid") return "paid";
  if (!payment.razorpayOrderId) return "pending";
  const creds = credentials();
  const { items } = await fetchOrderPayments(creds, payment.razorpayOrderId).catch(providerError);
  await payments().updateOne({ _id: payment._id }, { $set: { lastCheckedAt: new Date() } });
  const matching = items.filter((p) => amountMatches(p, payment.amountPaise, "exact"));
  // Only captured money counts: an uncaptured payment Razorpay auto-refunded shows as "refunded" and must not add credits.
  const captured = matching.find((p) => p.status === "captured");
  if (captured) {
    await fulfilTopUp(payment, captured.id, source);
    return "paid";
  }
  const authorized = matching.find((p) => p.status === "authorized");
  if (authorized) {
    await captureOnce(creds, authorized.id, payment.amountPaise);
    await fulfilTopUp(payment, authorized.id, source);
    return "paid";
  }
  // Only failed attempts (or none). Leave it open for a day in case the customer retries.
  if (items.length > 0 && items.every((p) => p.status === "failed") && Date.now() - payment.createdAt.getTime() > 24 * 3600_000) {
    await payments().updateOne({ _id: payment._id, status: "created" }, { $set: { status: "failed", updatedAt: new Date() } });
    return "failed";
  }
  return "pending";
}

/** Legacy subscriptions: credit every charged month we may have missed. */
export async function settleSubscription(sub: SubscriptionDoc): Promise<number> {
  const creds = credentials();
  const { items } = await fetchSubscriptionInvoices(creds, sub.razorpaySubscriptionId).catch(providerError);
  await subscriptions().updateOne({ _id: sub._id }, { $set: { lastCheckedAt: new Date() } });
  let credited = 0;
  for (const invoice of items) {
    if (invoice.status !== "paid" || !invoice.payment_id) continue;
    if (!amountMatches({ amount: invoice.amount }, sub.amountPaise, "at_least")) {
      logger.error("billing", `subscription invoice amount mismatch; credits NOT added (expected ${sub.amountPaise} paise)`);
      continue;
    }
    const result = await fulfilSubscriptionPayment(sub, invoice.payment_id, "renewal");
    if (result.applied) credited++;
  }
  if (items.some((i) => i.status === "paid")) {
    await fetchSubscription(creds, sub.razorpaySubscriptionId).then(syncSubscription).catch(() => undefined);
  }
  return credited;
}

const RECHECK_AFTER_MS = 60_000;

/**
 * Recover this customer's recent unconfirmed payments (last 30 days). Runs
 * when they open Plans & credits and after any checkout window closes.
 * Each order is checked at most once a minute.
 */
export async function recoverPayments(userId: string): Promise<{ credited: number }> {
  if (!isRazorpayConfigured()) return { credited: 0 };
  await ensureIndexes();
  const since = new Date(Date.now() - 30 * 24 * 3600_000);
  const recheck = new Date(Date.now() - RECHECK_AFTER_MS);
  const due = { $or: [{ lastCheckedAt: { $exists: false } }, { lastCheckedAt: null }, { lastCheckedAt: { $lt: recheck } }] };
  const [openOrders, recentSubs] = await Promise.all([
    payments().find({ userId: oid(userId), kind: "topup", status: "created", createdAt: { $gte: since }, ...due }).sort({ createdAt: -1 }).limit(5).toArray(),
    subscriptions().find({ userId: oid(userId), createdAt: { $gte: since }, ...due }).sort({ createdAt: -1 }).limit(3).toArray(),
  ]);
  let credited = 0;
  for (const order of openOrders) {
    try {
      if ((await settleTopUpOrder(order, "checkout")) === "paid") credited++;
    } catch (error) {
      logger.error("billing", "payment recovery failed for an order", error);
    }
  }
  for (const sub of recentSubs) {
    try {
      credited += await settleSubscription(sub);
    } catch (error) {
      logger.error("billing", "payment recovery failed for a subscription", error);
    }
  }
  return { credited };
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

/** Legacy subscriptions: stop renewing at the end of the paid month. */
export async function cancelMySubscription(userId: string) {
  const creds = credentials();
  const sub = await currentSubscription(userId);
  if (!sub) throw new BillingError("not_found", "You don't have a monthly plan to cancel.", 404);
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
    payment?: { entity?: { id?: string; order_id?: string | null; status?: string; amount?: number; currency?: string } };
    refund?: { entity?: { id?: string; payment_id?: string; amount?: number } };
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
      if (record) {
        if (!amountMatches(payment, record.amountPaise)) {
          logger.error("billing", `webhook amount/currency mismatch on an order; credits NOT added (expected ${record.amountPaise} paise)`);
        } else {
          await fulfilTopUp(record, payment.id, "webhook");
        }
      }
    }
    // Accounts without auto-capture: capture, then credit.
    if (event === "payment.authorized" && payment?.order_id) {
      const record = await payments().findOne({ razorpayOrderId: payment.order_id, kind: "topup" });
      if (record) await settleTopUpOrder(record, "webhook");
    }

    // Refunds are issued by hand from the Razorpay dashboard. Record them on the
    // payment; whoever issued the refund decides whether to take the credits back
    // (Admin → customer → Credits). Credits are never removed automatically.
    if ((event === "refund.processed" || event === "refund.created" || event === "payment.refunded") && (body.payload?.refund?.entity?.payment_id || payment?.id)) {
      const paymentId = body.payload?.refund?.entity?.payment_id ?? payment?.id;
      await payments().updateOne({ razorpayPaymentId: paymentId }, { $set: { refundedAt: new Date(), updatedAt: new Date() } });
      logger.warn("billing", `refund recorded for a payment (${body.payload?.refund?.entity?.amount ?? "?"} paise)`);
    }

    if (remoteSub?.id) {
      const sub = await subscriptions().findOne({ razorpaySubscriptionId: remoteSub.id });
      if (sub) {
        if (event === "subscription.charged" && payment?.id) {
          if (!amountMatches(payment, sub.amountPaise, "at_least")) {
            logger.error("billing", `subscription charge amount/currency mismatch; credits NOT added (expected ${sub.amountPaise} paise)`);
          } else {
            await fulfilSubscriptionPayment(sub, payment.id, "renewal");
          }
        }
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
