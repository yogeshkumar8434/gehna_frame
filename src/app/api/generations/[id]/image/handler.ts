import { NextResponse } from "next/server";
import type { AllowedMimeType } from "@/lib/agent/config";
import type { FindOwnedImage } from "@/lib/db/generation-types";
import { extensionFor, type ImageVariant } from "@/lib/storage/image-keys";
import { StorageError, type ImageStore } from "@/lib/storage/types";
import { logger } from "@/lib/logger";

export type ImageAccessDeps = {
  authenticate: (request: Request) => Promise<{ userId: string } | null>;
  findOwnedImage: FindOwnedImage;
  store: ImageStore;
};

const GENERATION_ID = /^[0-9a-f]{24}$/;
const NO_STORE = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };

function error(status: number, errorCode: string, message: string) {
  return NextResponse.json({ status: "error", error: message, errorCode }, { status, headers: NO_STORE });
}

/**
 * GET /api/generations/{id}/image?variant=generated|original&download=1
 *
 * Verifies the session and that the generation belongs to the signed-in user
 * (looked up in MongoDB — the client never supplies an S3 key), then
 * redirects to a 15-minute presigned S3 URL. `download=1` makes the browser
 * save the file. Another user's id returns the same 404 as a missing one.
 */
export function createImageAccessHandler({ authenticate, findOwnedImage, store }: ImageAccessDeps) {
  return async function GET(request: Request, generationId: string) {
    let user: { userId: string } | null;
    try {
      user = await authenticate(request);
    } catch {
      return error(503, "auth_unavailable", "We couldn't verify your session. Please try again.");
    }
    if (!user) return error(401, "unauthorized", "Please sign in to view this image.");

    const params = new URL(request.url).searchParams;
    const variant = (params.get("variant") ?? "generated") as ImageVariant;
    if (!GENERATION_ID.test(generationId) || (variant !== "generated" && variant !== "original")) {
      return error(404, "not_found", "Image not found.");
    }

    try {
      const image = await findOwnedImage({ generationId, userId: user.userId, variant });
      if (!image) return error(404, "not_found", "Image not found.");
      if (!(await store.exists(image.key))) return error(404, "not_found", "This image is no longer available.");

      const slug = (image.jewelleryType ?? "jewellery").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "jewellery";
      const downloadName =
        params.get("download") === "1"
          ? `gehnaframe-${slug}${variant === "original" ? "-original" : ""}.${extensionFor(image.mimeType as AllowedMimeType)}`
          : undefined;
      const url = await store.signedUrl(image.key, { downloadName });
      return NextResponse.redirect(url, { status: 302, headers: NO_STORE });
    } catch (err) {
      if (err instanceof StorageError) {
        logger.error("api/generations/image", `storage ${err.code}`, err, { storage_code: err.code });
        return error(503, "storage_unavailable", "Image storage is temporarily unavailable. Please try again shortly.");
      }
      logger.error("api/generations/image", "lookup failed", err);
      return error(503, "storage_unavailable", "We couldn't load this image. Please try again.");
    }
  };
}
