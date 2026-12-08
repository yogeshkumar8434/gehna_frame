import { cancelMySubscription } from "@/lib/billing/service";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

/** POST /api/billing/cancel — stop the plan at the end of the paid month. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if ("response" in auth) return auth.response;
  try {
    await cancelMySubscription(auth.user.userId);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error, "cancel");
  }
}
