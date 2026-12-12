import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { getBalance } from "@/lib/billing/credits";
import { recoverPayments } from "@/lib/billing/service";
import { apiUser, errorResponse, json, sameOrigin } from "../shared";

/**
 * POST /api/billing/sync — ask Razorpay about this user's unconfirmed payments
 * and add any credits they paid for. Called when the checkout window closes
 * without a confirmed success (e.g. a failed attempt, then a successful retry).
 */
export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  try {
    const { credited } = await recoverPayments(auth.user.userId);
    return json({ credited, balance: await getBalance(auth.user.userId) });
  } catch (error) {
    return errorResponse(error, "sync");
  }
});
