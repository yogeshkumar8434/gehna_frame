import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { BillingError, handleWebhook } from "@/lib/billing/service";
import { logger } from "@/lib/logger";
import { json } from "../shared";

/**
 * POST /api/billing/webhook — Razorpay webhooks.
 * Configure in Razorpay Dashboard → Webhooks with RAZORPAY_WEBHOOK_SECRET and events:
 * order.paid, payment.captured, payment.authorized, subscription.activated, subscription.charged,
 * subscription.pending, subscription.halted, subscription.cancelled,
 * subscription.completed, subscription.paused, subscription.resumed.
 * Credit packs and the trial pack are one-time orders (order.paid / payment.*).
 * Keep the subscription.* events on: members who subscribed before packs
 * replaced monthly plans still renew, and each renewal is credited here.
 */
export const POST = withApiMonitoring(async function post(request: Request) {
  // The signature covers the exact raw body, so read it as text before parsing.
  const raw = await request.text();
  try {
    const result = await handleWebhook(raw, request.headers.get("x-razorpay-signature"), request.headers.get("x-razorpay-event-id"));
    return json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof BillingError) return json({ error: error.message }, error.httpStatus);
    logger.error("billing", "webhook failed", error);
    // 500 makes Razorpay retry later.
    return json({ error: "Webhook processing failed." }, 500);
  }
});
