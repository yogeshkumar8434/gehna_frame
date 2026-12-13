import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { parsePurchaseRequest } from "@/lib/billing/packs";
import { startPurchase } from "@/lib/billing/service";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

/**
 * POST /api/billing/checkout  { "kind": "trial" } | { "kind": "pack", "planId": "starter" | "growth" | "studio" }
 * Creates a one-time Razorpay order priced from server config and returns what
 * Razorpay Checkout needs (public key id only, never the secret). Monthly
 * subscriptions and the old 10-credit top-up are no longer sold: those kinds
 * get errorCode "no_longer_offered".
 */
export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if (auth.response) return auth.response;

  // Remote kill switch (PostHog feature flag "pause-checkout"); off unless set in PostHog.
  if (await getServerFlag("pause-checkout", auth.user.userId)) {
    return json({ error: "Payments are paused for a short while. Please try again soon.", errorCode: "checkout_paused" }, 503);
  }

  const purchase = parsePurchaseRequest(await request.json().catch(() => null));
  if (purchase === "no_longer_offered") {
    return json(
      { error: "Monthly plans and the 10-credit top-up are no longer offered. Please refresh the page and choose a credit pack.", errorCode: "no_longer_offered" },
      410,
    );
  }
  if (typeof purchase === "string") return json({ error: "Choose a credit pack.", errorCode: "invalid_request" }, 400);
  try {
    return json(await startPurchase(auth.user, purchase));
  } catch (error) {
    return errorResponse(error, "checkout");
  }
});
