import { getBillingSummary } from "@/lib/billing/service";
import { apiUser, errorResponse, json } from "../shared";

/** GET /api/billing/summary — the signed-in user's credits and plan. */
export async function GET(request: Request) {
  const auth = await apiUser(request);
  if ("response" in auth) return auth.response;
  try {
    return json(await getBillingSummary(auth.user.userId));
  } catch (error) {
    return errorResponse(error, "summary");
  }
}
