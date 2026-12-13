/**
 * Photo feedback: why a customer is unhappy with generated photos, so the team
 * can improve the AI. Not a refund request. Client-safe (no server imports):
 * the form validates with the same rules the API enforces.
 */

/** Quick reasons a customer can tick. Stored as these ids; labels live in src/i18n/messages/feedback.ts. */
export const FEEDBACK_REASONS = [
  "details_changed",
  "wrong_colour",
  "stones_wrong",
  "warped",
  "extra_jewellery",
  "model_pose",
  "lighting_background",
  "other",
] as const;
export type FeedbackReason = (typeof FEEDBACK_REASONS)[number];

export const FEEDBACK_MAX_PHOTOS = 5;
export const FEEDBACK_TEXT_MIN = 10;
export const FEEDBACK_TEXT_MAX = 1000;

/** Anything far beyond the form's own limits is not a real submission. */
const RAW_TEXT_LIMIT = 5000;
const RAW_LIST_LIMIT = 50;
const PHOTO_ID = /^[0-9a-f]{24}$/;

export type FeedbackInput = { photoIds: string[]; reasons: FeedbackReason[]; text: string };

export type FeedbackErrorCode =
  | "invalid_request"
  | "no_photos"
  | "too_many_photos"
  | "invalid_photo"
  | "invalid_reason"
  | "text_short"
  | "text_long";

export function isFeedbackReason(value: unknown): value is FeedbackReason {
  return typeof value === "string" && (FEEDBACK_REASONS as readonly string[]).includes(value);
}

/** Trim, normalise line breaks and drop control characters (keeps newlines and tabs). */
export function cleanFeedbackText(value: string): string {
  return (
    value
      .replace(/\r\n?/g, "\n")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .trim()
  );
}

/**
 * Validate an untrusted feedback body. Photo ids are deduped and must be 1 to 5
 * well-formed ids (ownership is checked separately, on the server); reasons
 * must come from FEEDBACK_REASONS; text is trimmed, must be at least 10
 * characters and is cut to 1,000 (bodies far over that are rejected).
 */
export function parseFeedbackInput(raw: unknown): { ok: true; value: FeedbackInput } | { ok: false; code: FeedbackErrorCode } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, code: "invalid_request" };
  const body = raw as Record<string, unknown>;

  const ids = body.photoIds;
  if (!Array.isArray(ids) || ids.length > RAW_LIST_LIMIT) return { ok: false, code: Array.isArray(ids) ? "too_many_photos" : "no_photos" };
  if (!ids.every((id): id is string => typeof id === "string" && PHOTO_ID.test(id))) return { ok: false, code: "invalid_photo" };
  const photoIds = [...new Set(ids)];
  if (photoIds.length === 0) return { ok: false, code: "no_photos" };
  if (photoIds.length > FEEDBACK_MAX_PHOTOS) return { ok: false, code: "too_many_photos" };

  const rawReasons = body.reasons ?? [];
  if (!Array.isArray(rawReasons) || rawReasons.length > RAW_LIST_LIMIT) return { ok: false, code: "invalid_reason" };
  if (!rawReasons.every(isFeedbackReason)) return { ok: false, code: "invalid_reason" };
  // Keep the fixed order of the list, whatever order they were ticked in.
  const reasons = FEEDBACK_REASONS.filter((r) => rawReasons.includes(r));

  if (typeof body.text !== "string" || body.text.length > RAW_TEXT_LIMIT) return { ok: false, code: typeof body.text === "string" ? "text_long" : "text_short" };
  // The form stops at 1,000 characters; anything longer from another client is cut, not stored whole.
  const text = cleanFeedbackText(body.text).slice(0, FEEDBACK_TEXT_MAX).trim();
  if (text.length < FEEDBACK_TEXT_MIN) return { ok: false, code: "text_short" };

  return { ok: true, value: { photoIds, reasons, text } };
}
