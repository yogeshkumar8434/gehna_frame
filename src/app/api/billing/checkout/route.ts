import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { startSubscription, startTopUp } from "@/lib/billing/service";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

/**
 * POST /api/billing/checkout  { "kind": "topup" } | { "kind": "trial" } | { "kind": "pack", "planId": "starter" } | { "kind": "subscription", "planId": "growth" }
 * Creates a Razorpay order/subscription priced from server config and returns
 * what Razorpay Checkout needs (public key id only — never the secret).
 */
export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if (auth.response) return auth.response;

  // Remote kill switch (PostHog feature flag "pause-checkout"); off unless set in PostHog.
  if (await getServerFlag("pause-checkout", auth.user.userId)) {
    return json({ error: "Payments are paused for a short while. Please try again soon.", errorCode: "checkout_paused" }, 503);
  }

  const body = (await request.json().catch(() => null)) as { kind?: unknown; planId?: unknown } | null;
  try {
    if (body?.kind === "topup") return json(await startTopUp(auth.user));
    if (body?.kind === "trial") return json(await startTopUp(auth.user, "trial"));
    if (body?.kind === "pack") return json(await startTopUp(auth.user, "plan", body.planId));
    if (body?.kind === "subscription") return json(await startSubscription(auth.user, body.planId));
    return json({ error: "Choose a plan or credit pack.", errorCode: "invalid_request" }, 400);
  } catch (error) {
    return errorResponse(error, "checkout");
  }
});
