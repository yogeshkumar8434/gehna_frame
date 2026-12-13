import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { cancelMySubscription } from "@/lib/billing/service";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

/** POST /api/billing/cancel: stop a legacy monthly plan at the end of its paid month (packs need no cancelling). */
export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  try {
    await cancelMySubscription(auth.user.userId);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error, "cancel");
  }
});
