import { BillingError, handleWebhook } from "@/lib/billing/service";
import { json } from "../shared";

/**
 * POST /api/billing/webhook — Razorpay webhooks.
 * Configure in Razorpay Dashboard → Webhooks with RAZORPAY_WEBHOOK_SECRET and events:
 * order.paid, payment.captured, subscription.activated, subscription.charged,
 * subscription.pending, subscription.halted, subscription.cancelled,
 * subscription.completed, subscription.paused, subscription.resumed.
 */
export async function POST(request: Request) {
  // The signature covers the exact raw body, so read it as text before parsing.
  const raw = await request.text();
  try {
    const result = await handleWebhook(raw, request.headers.get("x-razorpay-signature"), request.headers.get("x-razorpay-event-id"));
    return json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof BillingError) return json({ error: error.message }, error.httpStatus);
    console.error("[billing] webhook failed:", error instanceof Error ? error.message : error);
    // 500 makes Razorpay retry later.
    return json({ error: "Webhook processing failed." }, 500);
  }
}
