/**
 * Photo feedback submission logic, free of server imports so tests can pass
 * fakes. The MongoDB implementation of the dependencies is in ./store.ts.
 */
import { parseFeedbackInput, type FeedbackErrorCode, type FeedbackReason } from "./schema";

/** A finished photo of the signed-in user, as stored in `generations`. */
export type OwnedPhoto = {
  id: string;
  generatedImageKey: string;
  originalImageKey: string | null;
  style: string | null;
  jewelleryType: string | null;
};

export type NewFeedback = {
  userId: string;
  photos: OwnedPhoto[];
  reasons: FeedbackReason[];
  text: string;
  locale: string;
  createdAt: Date;
};

export type FeedbackDeps = {
  /**
   * Finished photos among `ids` that belong to `userId`. Must filter by BOTH the
   * ids and the user id, so another user's photo is simply not returned.
   */
  findOwnedPhotos(userId: string, ids: string[]): Promise<OwnedPhoto[]>;
  /** Feedback this user sent since `since` (a cap that survives restarts, unlike the in-memory limiter). */
  countSince(userId: string, since: Date): Promise<number>;
  insert(feedback: NewFeedback): Promise<string>;
  now?: () => Date;
};

/** At most this many messages per user per day. */
export const FEEDBACK_DAILY_LIMIT = 20;

export type SubmitResult = { ok: true; id: string } | { ok: false; code: FeedbackErrorCode | "photos_not_found" | "daily_limit" };

/**
 * Validate and store one feedback message. `userId` must come from the session;
 * anything in the body (including a userId) is untrusted.
 */
export async function submitPhotoFeedback(deps: FeedbackDeps, userId: string, raw: unknown, locale: string): Promise<SubmitResult> {
  const parsed = parseFeedbackInput(raw);
  if (!parsed.ok) return parsed;
  const { photoIds, reasons, text } = parsed.value;

  const now = deps.now?.() ?? new Date();
  if ((await deps.countSince(userId, new Date(now.getTime() - 24 * 60 * 60 * 1000))) >= FEEDBACK_DAILY_LIMIT) {
    return { ok: false, code: "daily_limit" };
  }

  // Ownership: every requested id must come back for this user. Re-check the ids here too,
  // so a store that returned extra rows could never attach someone else's photo.
  const wanted = new Set(photoIds);
  const owned = (await deps.findOwnedPhotos(userId, photoIds)).filter((p) => wanted.has(p.id) && !!p.generatedImageKey);
  const byId = new Map(owned.map((p) => [p.id, p]));
  if (byId.size !== photoIds.length) return { ok: false, code: "photos_not_found" };

  const id = await deps.insert({
    userId,
    photos: photoIds.map((pid) => byId.get(pid)!),
    reasons,
    text,
    locale: locale === "hi" ? "hi" : "en",
    createdAt: now,
  });
  return { ok: true, id };
}
