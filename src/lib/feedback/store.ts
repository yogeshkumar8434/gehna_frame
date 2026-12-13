import "server-only";
import { ObjectId } from "mongodb";
import { ensureIndexes, generations, photoFeedback } from "@/lib/db/collections";
import { createRateLimiter } from "@/lib/profile/rate-limit";
import { isFeedbackReason, type FeedbackReason } from "./schema";
import type { FeedbackDeps } from "./service";

/** Submissions: 6 per 10 minutes per user (plus the daily cap in ./service.ts). */
export const feedbackLimiter = createRateLimiter({ limit: 6, windowMs: 10 * 60 * 1000 });

const toObjectId = (id: string) => {
  if (!ObjectId.isValid(id)) throw new Error("Invalid id");
  return new ObjectId(id);
};

/** MongoDB implementation of the submission dependencies. */
export const feedbackStore: FeedbackDeps = {
  async findOwnedPhotos(userId, ids) {
    await ensureIndexes();
    const docs = await generations()
      .find(
        { _id: { $in: ids.map(toObjectId) }, userId: toObjectId(userId), generatedImageKey: { $type: "string" } },
        { projection: { generatedImageKey: 1, originalImageKey: 1, jewelleryType: 1, "input.style": 1 } },
      )
      .limit(ids.length)
      .toArray();
    return docs.map((doc) => ({
      id: doc._id.toHexString(),
      generatedImageKey: doc.generatedImageKey as string,
      originalImageKey: doc.originalImageKey ?? null,
      style: doc.input?.style ?? null,
      jewelleryType: doc.jewelleryType ?? null,
    }));
  },

  async countSince(userId, since) {
    await ensureIndexes();
    return photoFeedback().countDocuments({ userId: toObjectId(userId), createdAt: { $gte: since } });
  },

  async insert(feedback) {
    await ensureIndexes();
    const { insertedId } = await photoFeedback().insertOne({
      _id: new ObjectId(),
      userId: toObjectId(feedback.userId),
      photos: feedback.photos.map((p) => ({
        generationId: toObjectId(p.id),
        generatedImageKey: p.generatedImageKey,
        originalImageKey: p.originalImageKey,
        style: p.style,
        jewelleryType: p.jewelleryType,
      })),
      reasons: feedback.reasons,
      text: feedback.text,
      locale: feedback.locale,
      status: "new",
      reviewedAt: null,
      reviewedBy: null,
      createdAt: feedback.createdAt,
    });
    return insertedId.toHexString();
  },
};

export type MyFeedback = { id: string; photoIds: string[]; reasons: FeedbackReason[]; text: string; reviewed: boolean; createdAt: Date };

/** The signed-in user's own recent feedback, newest first. Callers must pass the session's user id. */
export async function listMyFeedback(userId: string, limit = 10): Promise<MyFeedback[]> {
  const docs = await photoFeedback()
    .find({ userId: toObjectId(userId) }, { projection: { "photos.generationId": 1, reasons: 1, text: 1, status: 1, createdAt: 1 } })
    .sort({ createdAt: -1 })
    .limit(Math.min(Math.max(limit, 1), 50))
    .toArray();
  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    photoIds: doc.photos.map((p) => p.generationId.toHexString()),
    reasons: doc.reasons.filter(isFeedbackReason),
    text: doc.text,
    reviewed: doc.status === "reviewed",
    createdAt: doc.createdAt,
  }));
}

/**
 * For the admin image route: the stored S3 key of one photo attached to one
 * feedback message, plus the photo owner's id (to check the key's shape).
 * Only photos that are part of a feedback message can be opened this way.
 */
export async function findFeedbackPhoto(feedbackId: string, generationId: string) {
  if (!ObjectId.isValid(feedbackId) || !ObjectId.isValid(generationId)) return null;
  const doc = await photoFeedback().findOne({ _id: new ObjectId(feedbackId) }, { projection: { userId: 1, photos: 1 } });
  const photo = doc?.photos.find((p) => p.generationId.equals(generationId));
  return doc && photo ? { userId: doc.userId.toHexString(), generatedImageKey: photo.generatedImageKey, originalImageKey: photo.originalImageKey } : null;
}
