import { isLocale } from "@/i18n/config";
import { submitPhotoFeedback } from "@/lib/feedback/service";
import { feedbackLimiter, feedbackStore } from "@/lib/feedback/store";
import { logger } from "@/lib/logger";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { forbidden, json, sameOrigin, sessionUserId } from "../profile/shared";

const STATUS: Record<string, number> = { photos_not_found: 404, daily_limit: 429 };

/**
 * POST /api/feedback  JSON { photoIds: string[1..5], reasons?: string[], text: string, locale?: "en" | "hi" }
 *   201 { id }
 *   400 invalid_request | no_photos | too_many_photos | invalid_photo | invalid_reason | text_short | text_long
 *   401 unauthorized | 403 forbidden (cross-site) | 404 photos_not_found | 429 rate_limited | daily_limit | 503 unavailable
 *
 * Feedback on the signed-in user's own photos, to improve the AI (not a refund
 * request). The user is always the session's; every photo id is checked against
 * that user in MongoDB. The text is never logged.
 */
export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  if (!feedbackLimiter.take(auth.userId)) {
    return json({ error: "Too many messages. Please wait a few minutes and try again.", errorCode: "rate_limited" }, 429);
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    const locale = isLocale(body?.locale) ? body.locale : "en";
    const result = await submitPhotoFeedback(feedbackStore, auth.userId, body, locale);
    if (!result.ok) return json({ error: "Please check your feedback and try again.", errorCode: result.code }, STATUS[result.code] ?? 400);
    return json({ id: result.id }, 201);
  } catch (error) {
    logger.error("api/feedback", "save failed", error);
    return json({ error: "We couldn't send your feedback. Please try again.", errorCode: "unavailable" }, 503);
  }
});
