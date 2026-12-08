/**
 * Minimal Razorpay REST client (no SDK) + signature checks.
 * Docs: https://razorpay.com/docs/api/  — amounts are in paise.
 *
 * Credentials are passed in, never read from the browser; nothing here logs
 * keys, secrets or full API responses.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.razorpay.com/v1";

export type RazorpayCredentials = { keyId: string; keySecret: string };

export class RazorpayError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "RazorpayError";
  }
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };
export type RazorpayPlan = { id: string };
export type RazorpaySubscription = {
  id: string;
  plan_id: string;
  status: string;
  current_end: number | null;
  notes?: Record<string, string>;
};

async function call<T>(creds: RazorpayCredentials, method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString("base64")}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => null)) as { error?: { description?: string } } | null;
  if (!response.ok) {
    // Razorpay error descriptions never contain credentials.
    throw new RazorpayError(payload?.error?.description?.slice(0, 200) || `Razorpay request failed (${response.status}).`, response.status);
  }
  return payload as T;
}

export function createOrder(
  creds: RazorpayCredentials,
  input: { amountPaise: number; receipt: string; notes: Record<string, string> },
) {
  return call<RazorpayOrder>(creds, "POST", "/orders", {
    amount: input.amountPaise,
    currency: "INR",
    receipt: input.receipt.slice(0, 40),
    notes: input.notes,
  });
}

export function createPlan(creds: RazorpayCredentials, input: { name: string; amountPaise: number; description: string }) {
  return call<RazorpayPlan>(creds, "POST", "/plans", {
    period: "monthly",
    interval: 1,
    item: { name: input.name, amount: input.amountPaise, currency: "INR", description: input.description },
  });
}

export function createSubscription(
  creds: RazorpayCredentials,
  input: { planId: string; notes: Record<string, string>; totalCount?: number },
) {
  return call<RazorpaySubscription>(creds, "POST", "/subscriptions", {
    plan_id: input.planId,
    // Monthly billing cycles before the subscription ends (10 years); users cancel any time.
    total_count: input.totalCount ?? 120,
    quantity: 1,
    customer_notify: 1,
    notes: input.notes,
  });
}

export function fetchSubscription(creds: RazorpayCredentials, id: string) {
  return call<RazorpaySubscription>(creds, "GET", `/subscriptions/${encodeURIComponent(id)}`);
}

export function cancelSubscription(creds: RazorpayCredentials, id: string, atCycleEnd: boolean) {
  return call<RazorpaySubscription>(creds, "POST", `/subscriptions/${encodeURIComponent(id)}/cancel`, {
    // true = stop at the end of the paid period (fails while no cycle is running).
    cancel_at_cycle_end: atCycleEnd,
  });
}

function hmac(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

function safeEqualHex(expected: string, received: unknown): boolean {
  if (typeof received !== "string" || !/^[0-9a-f]+$/i.test(received)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(received, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout success for an order: HMAC(order_id + "|" + payment_id). */
export function verifyOrderPayment(keySecret: string, orderId: string, paymentId: string, signature: unknown): boolean {
  return safeEqualHex(hmac(keySecret, `${orderId}|${paymentId}`), signature);
}

/** Checkout success for a subscription: HMAC(payment_id + "|" + subscription_id). */
export function verifySubscriptionPayment(keySecret: string, subscriptionId: string, paymentId: string, signature: unknown): boolean {
  return safeEqualHex(hmac(keySecret, `${paymentId}|${subscriptionId}`), signature);
}

/** Webhook: HMAC of the exact raw request body with the webhook secret. */
export function verifyWebhook(webhookSecret: string, rawBody: string, signature: unknown): boolean {
  return safeEqualHex(hmac(webhookSecret, rawBody), signature);
}
