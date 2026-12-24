import "server-only";
import { ObjectId } from "mongodb";
import { isOwnedImageKey } from "@/lib/storage/image-keys";
import { ensureIndexes, generations, type GenerationDoc } from "./collections";
import type { FindOwnedImage, GenerationRecorder } from "./generation-types";
import { logger } from "@/lib/logger";

/** A run not updated for this long is treated as abandoned by the concurrency limit. */
const ACTIVE_RUN_WINDOW_MS = 15 * 60 * 1000;

function toObjectId(id: string): ObjectId {
  if (!ObjectId.isValid(id)) throw new Error("Invalid id");
  return new ObjectId(id);
}

/** Bookkeeping that must never break a generation the user is waiting for. */
async function bestEffort(label: string, write: () => Promise<unknown>) {
  try {
    await write();
  } catch (error) {
    logger.error("db/generations", `${label} failed`, error);
  }
}

export const generationRecorder: GenerationRecorder = {
  async activeRuns(userId) {
    await ensureIndexes();
    return generations().countDocuments({
      userId: toObjectId(userId),
      status: "processing",
      updatedAt: { $gt: new Date(Date.now() - ACTIVE_RUN_WINDOW_MS) },
    });
  },

  async start({ userId, fileName, original, style, format, category }) {
    await ensureIndexes();
    const now = new Date();
    const { insertedId } = await generations().insertOne({
      _id: new ObjectId(),
      userId: toObjectId(userId),
      status: "processing",
      jewelleryType: null,
      models: { vision: null, image: null },
      input: { fileName, mimeType: original.mimeType, bytes: original.bytes, style, ...(format ? { format } : {}), ...(category ? { category } : {}) },
      originalImageKey: original.key,
      generatedImageKey: null,
      output: null,
      metadata: {},
      error: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    });
    return insertedId.toHexString();
  },

  async analysed(id, jewelleryType) {
    await bestEffort("analysed", () =>
      generations().updateOne({ _id: toObjectId(id) }, { $set: { jewelleryType, updatedAt: new Date() } }),
    );
  },

  async generatedStored(id, image, imageModel) {
    const result = await generations().updateOne(
      { _id: toObjectId(id) },
      {
        $set: {
          generatedImageKey: image.key,
          output: { mimeType: image.mimeType, bytes: image.bytes, ...(image.watermarked ? { watermarked: true } : {}) },
          "models.image": imageModel,
          updatedAt: new Date(),
        },
      },
    );
    if (result.matchedCount !== 1) throw new Error("Generation record not found");
  },

  async succeeded(id, outcome) {
    const now = new Date();
    await bestEffort("succeeded", () =>
      generations().updateOne(
        { _id: toObjectId(id) },
        { $set: { status: "succeeded", ...outcome, updatedAt: now, completedAt: now } },
      ),
    );
  },

  async failed(id, { status, code, message, jewelleryType }, { imagesDeleted }) {
    const now = new Date();
    await bestEffort("failed", () =>
      generations().updateOne(
        // Never overwrite a run that already succeeded (e.g. a late disconnect).
        { _id: toObjectId(id), status: "processing" },
        {
          $set: {
            status,
            error: { code, message: message.slice(0, 500) },
            ...(jewelleryType ? { jewelleryType } : {}),
            ...(imagesDeleted ? { originalImageKey: null, generatedImageKey: null, output: null } : {}),
            updatedAt: now,
            completedAt: now,
          },
        },
      ),
    );
  },
};

/**
 * Ownership check for image access: the record is looked up by id AND the
 * session's user id, so another user's generation id simply isn't found.
 */
export const findOwnedImage: FindOwnedImage = async ({ generationId, userId, variant }) => {
  if (!ObjectId.isValid(generationId) || !ObjectId.isValid(userId)) return null;
  const doc = await generations().findOne(
    { _id: new ObjectId(generationId), userId: new ObjectId(userId) },
    { projection: { originalImageKey: 1, generatedImageKey: 1, input: 1, output: 1, jewelleryType: 1 } },
  );
  if (!doc) return null;
  const key = variant === "original" ? doc.originalImageKey : doc.generatedImageKey;
  const mimeType = variant === "original" ? doc.input?.mimeType : doc.output?.mimeType;
  if (!key || !mimeType || !isOwnedImageKey(key, variant, userId)) return null;
  return { key, mimeType, jewelleryType: doc.jewelleryType };
};

export type GenerationSummary = Pick<GenerationDoc, "status" | "jewelleryType" | "createdAt"> & {
  id: string;
  qualityStatus: string | null;
  hasImage: boolean;
};

/** The signed-in user's most recent generations. Callers must pass the session's user id. */
export async function listRecentGenerations(userId: string, limit = 10): Promise<GenerationSummary[]> {
  const docs = await generations()
    .find(
      { userId: toObjectId(userId) },
      { projection: { status: 1, jewelleryType: 1, createdAt: 1, generatedImageKey: 1, "metadata.qualityStatus": 1 } },
    )
    .sort({ createdAt: -1 })
    .limit(Math.min(Math.max(limit, 1), 50))
    .toArray();
  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    status: doc.status,
    jewelleryType: doc.jewelleryType,
    createdAt: doc.createdAt,
    qualityStatus: doc.metadata?.qualityStatus ?? null,
    hasImage: Boolean(doc.generatedImageKey),
  }));
}

export type PhotoSummary = { id: string; jewelleryType: string | null; style: string | null; createdAt: Date };

/**
 * Finished photos for the signed-in user's gallery, newest first. Pages with a
 * `before` cursor (the createdAt of the last photo shown). Callers must pass the
 * session's user id.
 */
export async function listPhotos(
  userId: string,
  { style, before, limit = 24 }: { style?: string; before?: Date; limit?: number } = {},
): Promise<{ photos: PhotoSummary[]; hasMore: boolean }> {
  const take = Math.min(Math.max(limit, 1), 60);
  const docs = await generations()
    .find(
      {
        userId: toObjectId(userId),
        generatedImageKey: { $type: "string" },
        ...(style ? { "input.style": style } : {}),
        ...(before ? { createdAt: { $lt: before } } : {}),
      },
      { projection: { jewelleryType: 1, createdAt: 1, "input.style": 1 } },
    )
    .sort({ createdAt: -1 })
    .limit(take + 1)
    .toArray();
  return {
    photos: docs.slice(0, take).map((doc) => ({
      id: doc._id.toHexString(),
      jewelleryType: doc.jewelleryType,
      style: doc.input?.style ?? null,
      createdAt: doc.createdAt,
    })),
    hasMore: docs.length > take,
  };
}

/** How many finished photos the user has. */
export async function countPhotos(userId: string): Promise<number> {
  return generations().countDocuments({ userId: toObjectId(userId), generatedImageKey: { $type: "string" } });
}
