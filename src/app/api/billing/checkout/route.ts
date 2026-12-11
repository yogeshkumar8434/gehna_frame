import { startSubscription, startTopUp } from "@/lib/billing/service";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

/**
 * POST /api/billing/checkout  { "kind": "topup" } | { "kind": "trial" } | { "kind": "subscription", "planId": "growth" }
 * Creates a Razorpay order/subscription priced from server config and returns
 * what Razorpay Checkout needs (public key id only — never the secret).
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if ("response" in auth) return auth.response;

  const body = (await request.json().catch(() => null)) as { kind?: unknown; planId?: unknown } | null;
  try {
    if (body?.kind === "topup") return json(await startTopUp(auth.user));
    if (body?.kind === "trial") return json(await startTopUp(auth.user, "trial"));
    if (body?.kind === "subscription") return json(await startSubscription(auth.user, body.planId));
    return json({ error: "Choose a plan or credit pack.", errorCode: "invalid_request" }, 400);
  } catch (error) {
    return errorResponse(error, "checkout");
  }
}
