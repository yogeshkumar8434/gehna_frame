import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { getBillingSummary } from "@/lib/billing/service";
import { apiUser, errorResponse, json } from "../shared";

/** GET /api/billing/summary — the signed-in user's credits and plan. */
export const GET = withApiMonitoring(async function get(request: Request) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  try {
    return json(await getBillingSummary(auth.user.userId));
  } catch (error) {
    return errorResponse(error, "summary");
  }
});
