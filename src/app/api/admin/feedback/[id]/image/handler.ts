import { NextResponse } from "next/server";
import { isOwnedImageKey, previewKeyFor } from "@/lib/storage/image-keys";
import { StorageError, type ImageStore } from "@/lib/storage/types";
import { logger } from "@/lib/logger";

export type FeedbackImageDeps = {
  /** True only for a signed-in admin (verified email in ADMIN_EMAILS). */
  isAdmin: (request: Request) => Promise<boolean>;
  findFeedbackPhoto: (
    feedbackId: string,
    generationId: string,
  ) => Promise<{ userId: string; generatedImageKey: string; originalImageKey: string | null } | null>;
  store: ImageStore;
};

const ID = /^[0-9a-f]{24}$/;
const NO_STORE = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };

function error(status: number, errorCode: string, message: string) {
  return NextResponse.json({ status: "error", error: message, errorCode }, { status, headers: NO_STORE });
}

/**
 * GET /api/admin/feedback/{id}/image?photo={generationId}&variant=generated|original|preview
 *
 * Admins only (everyone else gets the same 404 as a missing image). Serves only
 * photos the customer attached to that feedback message: the key comes from the
 * feedback record (never the request) and must have the exact shape we generate
 * for that customer. Redirects to a short-lived presigned S3 URL.
 */
export function createFeedbackImageHandler({ isAdmin, findFeedbackPhoto, store }: FeedbackImageDeps) {
  return async function GET(request: Request, feedbackId: string) {
    let admin = false;
    try {
      admin = await isAdmin(request);
    } catch {
      return error(503, "auth_unavailable", "Couldn't verify your session. Please try again.");
    }
    if (!admin) return error(404, "not_found", "Not found.");

    const params = new URL(request.url).searchParams;
    const generationId = params.get("photo") ?? "";
    const requested = params.get("variant") ?? "generated";
    if (!ID.test(feedbackId) || !ID.test(generationId) || !["generated", "original", "preview"].includes(requested)) {
      return error(404, "not_found", "Image not found.");
    }

    try {
      const photo = await findFeedbackPhoto(feedbackId, generationId);
      if (!photo) return error(404, "not_found", "Image not found.");
      const variant = requested === "original" ? "original" : "generated";
      const key = variant === "original" ? photo.originalImageKey : photo.generatedImageKey;
      if (!key || !isOwnedImageKey(key, variant, photo.userId)) return error(404, "not_found", "Image not found.");

      if (requested === "preview") {
        const previewKey = previewKeyFor(key);
        if (previewKey && (await store.exists(previewKey))) {
          return NextResponse.redirect(await store.signedUrl(previewKey, { stable: true }), { status: 302, headers: NO_STORE });
        }
      }
      if (!(await store.exists(key))) return error(404, "not_found", "This image is no longer available.");
      return NextResponse.redirect(await store.signedUrl(key, { stable: true }), { status: 302, headers: NO_STORE });
    } catch (err) {
      if (err instanceof StorageError) {
        logger.error("api/admin/feedback/image", `storage ${err.code}`, err, { storage_code: err.code });
        return error(503, "storage_unavailable", "Image storage is temporarily unavailable.");
      }
      logger.error("api/admin/feedback/image", "lookup failed", err);
      return error(503, "storage_unavailable", "Couldn't load this image.");
    }
  };
}
