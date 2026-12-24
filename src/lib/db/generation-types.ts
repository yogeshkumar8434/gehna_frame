/**
 * Types for the `generations` collection, shared by the API handlers and the
 * MongoDB store. Kept free of server imports so tests can use fakes.
 */
import type { ImageVariant } from "@/lib/storage/image-keys";

/** Lifecycle of one generation run. */
export type GenerationRunStatus =
  | "processing" // accepted; the agent is running
  | "succeeded" // an image was produced (see metadata.qualityStatus)
  | "rejected" // the upload was not usable jewellery
  | "failed" // provider/config/storage/internal error
  | "cancelled"; // the client disconnected before completion

/** An image stored in S3. Only the key and metadata are kept in MongoDB — never bytes. */
export type StoredImage = {
  key: string;
  mimeType: string;
  bytes: number;
  /** True when a free credit paid for the photo and it carries the GehnaFrame watermark. */
  watermarked?: boolean;
};

export type GenerationStart = {
  userId: string;
  /** Sanitised original file name, for display only (never used as a storage key). */
  fileName: string;
  original: StoredImage;
  /** Photography style the user chose (see photography-styles.ts). */
  style: string;
  /** Output size and jewellery type the user chose (see photo-options.ts). */
  format?: string;
  category?: string | null;
};

export type GenerationOutcome = {
  jewelleryType: string;
  models: { vision: string; image: string };
  metadata: {
    /** Automated quality review: passed | needs_review | unverified. */
    qualityStatus: string;
    failedChecks: string[];
    timingsMs: Record<string, number>;
  };
};

export type GenerationFailure = {
  status: Extract<GenerationRunStatus, "rejected" | "failed" | "cancelled">;
  code: string;
  message: string;
  jewelleryType?: string;
};

/** Persists the lifecycle of a generation. */
export interface GenerationRecorder {
  /** Runs of this user still in progress (recently updated), for the concurrency limit. */
  activeRuns(userId: string): Promise<number>;
  /** Create the record (with the stored original); returns its id. Throws on failure. */
  start(run: GenerationStart): Promise<string>;
  /** Best effort. */
  analysed(id: string, jewelleryType: string): Promise<void>;
  /** Record the stored generated image. Throws on failure so the caller can delete the object. */
  generatedStored(id: string, image: StoredImage, imageModel: string): Promise<void>;
  /** Best effort. */
  succeeded(id: string, outcome: GenerationOutcome): Promise<void>;
  /** Best effort. Pass `imagesDeleted` when the run's S3 objects were removed. */
  failed(id: string, failure: GenerationFailure, options: { imagesDeleted: boolean }): Promise<void>;
}

/** Trusted ownership lookup: the key for an image the user owns, or null. */
export type FindOwnedImage = (input: {
  generationId: string;
  userId: string;
  variant: ImageVariant;
}) => Promise<{ key: string; mimeType: string; jewelleryType: string | null } | null>;
