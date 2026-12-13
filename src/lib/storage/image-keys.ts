import { randomUUID } from "node:crypto";
import type { AllowedMimeType } from "@/lib/agent/config";

/**
 * S3 object keys. Always built on the server from the session's user id, a
 * random UUID and the MIME type sniffed from the bytes — never from the
 * uploaded file name or anything else the client sends.
 *
 *   originals/{userId}/{uuid}.{ext}
 *   generated/{userId}/{uuid}.{ext}
 */
export type ImageVariant = "original" | "generated";

const PREFIX: Record<ImageVariant, string> = { original: "originals", generated: "generated" };
const EXTENSION: Record<AllowedMimeType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const USER_ID = /^[A-Za-z0-9_-]{1,64}$/;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

export function extensionFor(mimeType: AllowedMimeType): string {
  return EXTENSION[mimeType];
}

export function newImageKey(variant: ImageVariant, userId: string, mimeType: AllowedMimeType): string {
  if (!USER_ID.test(userId)) throw new Error("Invalid user id for an image key");
  return `${PREFIX[variant]}/${userId}/${randomUUID()}.${EXTENSION[mimeType]}`;
}

/**
 * Key of the lightweight WebP preview of a generated photo (same folder, same id):
 *   generated/{userId}/{uuid}.png  ->  generated/{userId}/{uuid}-preview.webp
 */
export function previewKeyFor(generatedKey: string): string | null {
  const match = /^(generated\/[A-Za-z0-9_-]{1,64}\/[0-9a-f-]{36})\.(png|jpg|webp)$/.exec(generatedKey);
  return match ? `${match[1]}-preview.webp` : null;
}

/**
 * Defence in depth before signing: the key must have exactly the shape we
 * generate, for this variant and this user.
 */
export function isOwnedImageKey(key: string, variant: ImageVariant, userId: string): boolean {
  if (!USER_ID.test(userId)) return false;
  return new RegExp(`^${PREFIX[variant]}/${userId}/${UUID}\\.(jpg|png|webp)$`).test(key);
}
