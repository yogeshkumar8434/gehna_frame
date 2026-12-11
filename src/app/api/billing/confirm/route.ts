import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { confirmSubscription, confirmTopUp } from "@/lib/billing/service";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

type Body = {
  kind?: unknown;
  razorpay_payment_id?: unknown;
  razorpay_order_id?: unknown;
  razorpay_subscription_id?: unknown;
  razorpay_signature?: unknown;
};

/**
 * POST /api/billing/confirm — the Razorpay Checkout success payload.
 * Verifies the signature and adds the credits right away (the webhook does the
 * same idempotently, so credits arrive even if the browser closes first).
 */
export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if (auth.response) return auth.response;

  const body = ((await request.json().catch(() => null)) ?? {}) as Body;
  try {
    const result =
      body.kind === "subscription"
        ? await confirmSubscription(auth.user.userId, {
            subscriptionId: body.razorpay_subscription_id,
            paymentId: body.razorpay_payment_id,
            signature: body.razorpay_signature,
          })
        : await confirmTopUp(auth.user.userId, {
            orderId: body.razorpay_order_id,
            paymentId: body.razorpay_payment_id,
            signature: body.razorpay_signature,
          });
    return json({ balance: result.balance });
  } catch (error) {
    return errorResponse(error, "confirm");
  }
});
