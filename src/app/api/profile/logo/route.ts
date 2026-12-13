import { NextResponse } from "next/server";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { logger } from "@/lib/logger";
import { LOGO_MAX_BYTES, LogoError, normaliseLogo } from "@/lib/branding/logo";
import { isOwnedLogoKey, newLogoKey } from "@/lib/branding/logo-keys";
import { forgetLogo } from "@/lib/branding/service";
import { logoLimiter, profileSaveLimiter } from "@/lib/profile/rate-limit";
import { getLogoKey, removeLogo, setLogo, setLogoSize } from "@/lib/profile/service";
import { isLogoSize } from "@/lib/branding/placement";
import { imageStore } from "@/lib/storage/s3";
import { StorageError } from "@/lib/storage/types";
import { NO_STORE, forbidden, json, sameOrigin, sessionUserId, tooMany } from "../shared";

/**
 * The shop logo (private S3 object `logos/{userId}/{uuid}.png`).
 *
 * GET    /api/profile/logo         302 to a short-lived presigned URL of your own logo (no-store), 404 if none.
 *                                   Add any `?v=` to bust the browser cache after a change.
 * POST   /api/profile/logo         multipart/form-data, field `logo` (PNG/JPEG/WebP, max 2 MB).
 *                                   200 { profile, logoUrl } | 400/413/415/422 { errorCode } (see LogoErrorCode)
 * PATCH  /api/profile/logo         JSON { size: "small" | "medium" | "large" } → 200 { profile } | 400 invalid_size | 404 no_profile
 * DELETE /api/profile/logo         200 { profile }
 *
 * Writes need a same-site Origin and are rate limited per user (12 per 10 minutes).
 */
const STORAGE_DOWN = { error: "Logo storage is temporarily unavailable. Please try again shortly.", errorCode: "storage_unavailable" };
/** Room for multipart framing on top of the file. */
const MULTIPART_OVERHEAD = 256 * 1024;

const LOGO_STATUS: Record<LogoError["code"], number> = { too_large: 413, unsupported_type: 415, unreadable: 422, too_small: 422 };

async function deleteQuietly(key: string | null, userId: string) {
  if (!key || !isOwnedLogoKey(key, userId)) return;
  forgetLogo(key);
  await imageStore.delete(key).catch((error: unknown) => logger.error("api/profile/logo", "could not delete old logo", error));
}

export const GET = withApiMonitoring(async function get(request: Request) {
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  try {
    const key = await getLogoKey(auth.userId);
    if (!key || !isOwnedLogoKey(key, auth.userId)) return json({ error: "No logo yet.", errorCode: "not_found" }, 404);
    const url = await imageStore.signedUrl(key);
    return NextResponse.redirect(url, { status: 302, headers: { ...NO_STORE, "Referrer-Policy": "no-referrer" } });
  } catch (error) {
    if (error instanceof StorageError) return json(STORAGE_DOWN, 503);
    logger.error("api/profile/logo", "lookup failed", error);
    return json(STORAGE_DOWN, 503);
  }
});

export const POST = withApiMonitoring(async function post(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  if (!logoLimiter.take(auth.userId)) return tooMany();

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > LOGO_MAX_BYTES + MULTIPART_OVERHEAD) {
    return json({ error: "Logo must be 2 MB or smaller.", errorCode: "too_large" }, 413);
  }
  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("logo");
  } catch {
    return json({ error: "Choose a logo file to upload.", errorCode: "invalid_request" }, 400);
  }
  if (!file || typeof file === "string") return json({ error: "Choose a logo file to upload.", errorCode: "invalid_request" }, 400);
  if (file.size > LOGO_MAX_BYTES) return json({ error: "Logo must be 2 MB or smaller.", errorCode: "too_large" }, 413);

  let logo: Awaited<ReturnType<typeof normaliseLogo>>;
  try {
    logo = await normaliseLogo(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof LogoError) return json({ error: error.message, errorCode: error.code }, LOGO_STATUS[error.code]);
    logger.error("api/profile/logo", "logo processing failed", error);
    return json({ error: "We couldn't process this logo. Try another file.", errorCode: "unreadable" }, 422);
  }

  const key = newLogoKey(auth.userId);
  try {
    await imageStore.put(key, logo.data, "image/png");
  } catch (error) {
    logger.error("api/profile/logo", `upload failed: ${error instanceof StorageError ? error.code : "unknown"}`, error);
    return json(STORAGE_DOWN, 503);
  }
  try {
    const { previousKey, profile } = await setLogo(auth.userId, key);
    if (previousKey && previousKey !== key) await deleteQuietly(previousKey, auth.userId);
    return json({ profile, logoUrl: `/api/profile/logo?v=${Date.now()}`, width: logo.width, height: logo.height });
  } catch (error) {
    logger.error("api/profile/logo", "could not save logo on profile", error);
    await deleteQuietly(key, auth.userId);
    return json({ error: "We couldn't save your logo. Please try again.", errorCode: "unavailable" }, 503);
  }
});

export const PATCH = withApiMonitoring(async function patch(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  // Size clicks share the cheap profile-save allowance, not the upload one.
  if (!profileSaveLimiter.take(auth.userId)) return tooMany();
  const body = (await request.json().catch(() => null)) as { size?: unknown } | null;
  if (!isLogoSize(body?.size)) return json({ error: "Choose small, medium or large.", errorCode: "invalid_size" }, 400);
  try {
    const profile = await setLogoSize(auth.userId, body.size);
    if (!profile) return json({ error: "Set up your shop first.", errorCode: "no_profile" }, 404);
    return json({ profile });
  } catch (error) {
    logger.error("api/profile/logo", "size change failed", error);
    return json({ error: "We couldn't save that. Please try again.", errorCode: "unavailable" }, 503);
  }
});

export const DELETE = withApiMonitoring(async function del(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const auth = await sessionUserId(request);
  if (auth.response) return auth.response;
  if (!logoLimiter.take(auth.userId)) return tooMany();
  try {
    const { previousKey, profile } = await removeLogo(auth.userId);
    await deleteQuietly(previousKey, auth.userId);
    return json({ profile });
  } catch (error) {
    logger.error("api/profile/logo", "remove failed", error);
    return json({ error: "We couldn't remove your logo. Please try again.", errorCode: "unavailable" }, 503);
  }
});
