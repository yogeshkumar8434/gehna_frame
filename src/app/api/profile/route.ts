import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { logger } from "@/lib/logger";
import { profileSaveLimiter } from "@/lib/profile/rate-limit";
import { getBusinessProfile, isProfileComplete, saveBusinessProfile } from "@/lib/profile/service";
import { forbidden, json, sameOrigin, sessionUserId, tooMany } from "./shared";

/**
 * GET /api/profile -> 200 { profile: BusinessProfile | null, complete: boolean }
 *
 * PUT /api/profile  JSON { shopName, mobile, state, city?, address?, pincode? }
 *   200 { profile, complete: true }
 *   400 { errorCode: "invalid_profile", fieldErrors: { [field]: ProfileErrorCode } }
 *   401 unauthorized | 403 forbidden (cross-site) | 429 rate_limited | 503 unavailable
 *
 * The user is always the session's; a userId in the body is ignored.
 * `mobile` is returned as E.164 ("+919876543210").
 */
export const GET = withApiMonitoring(async function get(request: Request) {
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  try {
    const profile = await getBusinessProfile(auth.userId);
    return json({ profile, complete: isProfileComplete(profile) });
  } catch (error) {
    logger.error("api/profile", "load failed", error);
    return json({ error: "We couldn't load your shop details. Please try again.", errorCode: "unavailable" }, 503);
  }
});

export const PUT = withApiMonitoring(async function put(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  if (!profileSaveLimiter.take(auth.userId)) return tooMany();

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Please fill in your shop details.", errorCode: "invalid_request" }, 400);
  }
  try {
    const result = await saveBusinessProfile(auth.userId, {
      shopName: body.shopName,
      mobile: body.mobile,
      state: body.state,
      city: body.city,
      address: body.address,
      pincode: body.pincode,
    });
    if (!result.ok) {
      return json({ error: "Please check the highlighted fields.", errorCode: "invalid_profile", fieldErrors: result.errors }, 400);
    }
    return json({ profile: result.profile, complete: isProfileComplete(result.profile) });
  } catch (error) {
    logger.error("api/profile", "save failed", error);
    return json({ error: "We couldn't save your shop details. Please try again.", errorCode: "unavailable" }, 503);
  }
});
