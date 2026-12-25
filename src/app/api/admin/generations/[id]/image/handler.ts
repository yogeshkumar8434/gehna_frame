import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { isOwnedImageKey, previewKeyFor } from "@/lib/storage/image-keys";
import { StorageError, type ImageStore } from "@/lib/storage/types";

export type AdminActor = { id: string; email: string };
export type AdminImageVariant = "generated" | "original";

export type AdminImageDeps = {
  /** The signed-in admin (verified email in ADMIN_EMAILS), or null for everyone else. */
  getAdmin: (request: Request) => Promise<AdminActor | null>;
  findPhoto: (generationId: string) => Promise<{ userId: string; generatedImageKey: string | null; originalImageKey: string | null } | null>;
  /** Writes the audit log. If it throws, the image is not served. */
  recordView: (admin: AdminActor, userId: string, generationId: string, image: AdminImageVariant) => Promise<void>;
  store: ImageStore;
  /** Make the WebP preview of an older photo on first view (src/lib/storage/previews.ts). */
  ensurePreview?: (store: ImageStore, generatedKey: string) => Promise<boolean>;
};

const ID = /^[0-9a-f]{24}$/;
const NO_STORE = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };

function error(status: number, errorCode: string, message: string) {
  return NextResponse.json({ status: "error", error: message, errorCode }, { status, headers: NO_STORE });
}

/**
 * GET /api/admin/generations/{id}/image?variant=generated|original|preview
 *
 * Admins only (everyone else gets the same 404 as a missing image). Works for
 * any customer's photo: the S3 key comes from the generation record, never the
 * request, and must have the exact shape we generate for that customer.
 * Opening a full-size image is written to the audit log first; the small
 * `preview` used in admin lists is not. Redirects to a short-lived S3 URL.
 */
export function createAdminImageHandler({ getAdmin, findPhoto, recordView, store, ensurePreview }: AdminImageDeps) {
  return async function GET(request: Request, generationId: string) {
    let admin: AdminActor | null;
    try {
      admin = await getAdmin(request);
    } catch {
      return error(503, "auth_unavailable", "Couldn't verify your session. Please try again.");
    }
    if (!admin) return error(404, "not_found", "Not found.");

    const requested = new URL(request.url).searchParams.get("variant") ?? "generated";
    if (!ID.test(generationId) || !["generated", "original", "preview"].includes(requested)) {
      return error(404, "not_found", "Image not found.");
    }
    const variant: AdminImageVariant = requested === "original" ? "original" : "generated";

    try {
      const photo = await findPhoto(generationId);
      const key = variant === "original" ? photo?.originalImageKey : photo?.generatedImageKey;
      if (!photo || !key || !isOwnedImageKey(key, variant, photo.userId)) return error(404, "not_found", "Image not found.");

      if (requested === "preview") {
        const previewKey = previewKeyFor(key);
        if (previewKey && ((await store.exists(previewKey)) || (ensurePreview && (await ensurePreview(store, key))))) {
          return NextResponse.redirect(await store.signedUrl(previewKey, { stable: true }), { status: 302, headers: NO_STORE });
        }
        // No preview possible: fall through to the full image, which is audited.
      }
      if (!(await store.exists(key))) return error(404, "not_found", "This image is no longer available.");
      await recordView(admin, photo.userId, generationId, variant);
      return NextResponse.redirect(await store.signedUrl(key, { stable: true }), { status: 302, headers: NO_STORE });
    } catch (err) {
      logger.error("api/admin/generations/image", err instanceof StorageError ? `storage ${err.code}` : "lookup failed", err);
      return error(503, "storage_unavailable", "Couldn't load this image. Please try again.");
    }
  };
}
