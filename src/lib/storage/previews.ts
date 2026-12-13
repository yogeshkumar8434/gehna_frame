import "server-only";
import sharp from "sharp";
import { logger } from "@/lib/logger";
import { previewKeyFor } from "./image-keys";
import type { ImageStore } from "./types";

export { previewKeyFor };

/**
 * Lightweight WebP previews of generated photos for galleries and the studio
 * result. The original file in S3 is never changed: downloads always serve
 * the full-quality original.
 *
 * The preview key is derived from the original's key, so no database field is
 * needed:  generated/{userId}/{uuid}.png  ->  generated/{userId}/{uuid}-preview.webp
 * (same folder, so existing S3 permissions and per-user clean-up cover it).
 */
export const PREVIEW_MAX_EDGE = 1080;
const PREVIEW_QUALITY = 80;

/** Resize to at most 1080 px on the long edge, as WebP. Never enlarges. */
export async function makePreview(data: Buffer): Promise<Buffer> {
  return sharp(data, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize({ width: PREVIEW_MAX_EDGE, height: PREVIEW_MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: PREVIEW_QUALITY, effort: 4 })
    .toBuffer();
}

// At most two resizes at once: the server has 2 GB of memory.
let running = 0;
const waiting: (() => void)[] = [];
async function limited<T>(task: () => Promise<T>): Promise<T> {
  if (running >= 2) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await task();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

const inFlight = new Map<string, Promise<boolean>>();

/** Create and upload the preview for a generated photo. Returns false (never throws) if it couldn't. */
export function storePreview(store: ImageStore, generatedKey: string, data?: Buffer): Promise<boolean> {
  const key = previewKeyFor(generatedKey);
  if (!key || !store.putImmutable || (!data && !store.get)) return Promise.resolve(false);
  const existing = inFlight.get(key);
  if (existing) return existing;
  const job = limited(async () => {
    const source = data ?? (await store.get!(generatedKey));
    const preview = await makePreview(source);
    await store.putImmutable!(key, preview, "image/webp");
    return true;
  })
    .catch((error: unknown) => {
      // A preview that already exists (two requests raced) is fine.
      if ((error as { code?: string })?.code === "conflict") return true;
      logger.warn("previews", `could not create a preview: ${error instanceof Error ? error.message : "error"}`);
      return false;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, job);
  return job;
}
