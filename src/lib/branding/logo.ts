import sharp, { type OutputInfo } from "sharp";
import { sniffImageMime } from "@/lib/agent/config";

/**
 * Shop logo intake: PNG, JPEG or WebP only (checked from the bytes, never the
 * file name or the browser's claimed type). SVG, GIF, HEIC and anything else
 * are refused. The result is always a PNG with alpha, at most 800 x 800, with
 * empty transparent edges trimmed so placement maths sees the real mark.
 */
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_MAX_EDGE = 800;
export const LOGO_MIN_EDGE = 32;
/** Decoding guard: refuse images over 25 megapixels before they are decoded. */
const LOGO_MAX_INPUT_PIXELS = 25_000_000;
/** Work size for the trim scan (keeps the raw RGBA buffer under ~10 MB). */
const SCAN_EDGE = 1600;

export type LogoErrorCode = "too_large" | "unsupported_type" | "unreadable" | "too_small";

export class LogoError extends Error {
  constructor(
    readonly code: LogoErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "LogoError";
  }
}

export type NormalisedLogo = { data: Buffer; width: number; height: number; hasTransparency: boolean };

type Box = { left: number; top: number; width: number; height: number };

/** Bounding box of pixels for which `keep(offset)` is true, or null if none. */
function boundingBox(raw: Buffer, width: number, height: number, keep: (offset: number) => boolean): Box | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      if (keep(row + x * 4)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Grow a box by `pad` px on each side, clamped to the image. */
function pad(box: Box, padPx: number, width: number, height: number): Box {
  const left = Math.max(0, box.left - padPx);
  const top = Math.max(0, box.top - padPx);
  return {
    left,
    top,
    width: Math.min(width, box.left + box.width + padPx) - left,
    height: Math.min(height, box.top + box.height + padPx) - top,
  };
}

const isNearWhite = (raw: Buffer, o: number) => raw[o] >= 245 && raw[o + 1] >= 245 && raw[o + 2] >= 245;

/**
 * Validate, clean and re-encode an uploaded logo. Throws LogoError with a
 * client-safe code on any problem.
 */
export async function normaliseLogo(bytes: Buffer): Promise<NormalisedLogo> {
  if (bytes.length > LOGO_MAX_BYTES) throw new LogoError("too_large", "Logo must be 2 MB or smaller.");
  const mime = sniffImageMime(bytes);
  if (!mime) throw new LogoError("unsupported_type", "Upload a PNG, JPG or WebP logo.");

  let scan: { data: Buffer; info: OutputInfo };
  let sourceHasAlpha: boolean;
  try {
    const meta = await sharp(bytes, { limitInputPixels: LOGO_MAX_INPUT_PIXELS, failOn: "error" }).metadata();
    if (!meta.width || !meta.height) throw new LogoError("unreadable", "We couldn't read this image.");
    sourceHasAlpha = mime !== "image/jpeg" && !!meta.hasAlpha;
    // Upright, bounded working copy as raw RGBA.
    scan = await sharp(bytes, { limitInputPixels: LOGO_MAX_INPUT_PIXELS, failOn: "error" })
      .rotate()
      .resize({ width: SCAN_EDGE, height: SCAN_EDGE, fit: "inside", withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  } catch (error) {
    if (error instanceof LogoError) throw error;
    // Corrupt file, pixel limit exceeded, unsupported variant: all "unreadable".
    throw new LogoError("unreadable", "We couldn't read this image. Try saving it again as PNG or JPG.");
  }

  const { data: raw, info } = scan;
  const { width, height } = info;
  if (width < LOGO_MIN_EDGE || height < LOGO_MIN_EDGE) {
    throw new LogoError("too_small", `Logo must be at least ${LOGO_MIN_EDGE} x ${LOGO_MIN_EDGE} pixels.`);
  }

  // Trim only what is clearly empty.
  let crop: Box | null = null;
  let hasTransparency = false;
  if (sourceHasAlpha) {
    // Transparent PNG/WebP: crop to pixels that are not (almost) fully transparent.
    let transparent = 0;
    for (let o = 3; o < raw.length; o += 4) if (raw[o] < 250) transparent++;
    hasTransparency = transparent > 0;
    const box = boundingBox(raw, width, height, (o) => raw[o + 3] > 8);
    if (!box) throw new LogoError("unreadable", "This logo looks empty (fully transparent).");
    crop = pad(box, Math.round(Math.max(box.width, box.height) * 0.01), width, height);
  } else {
    // Opaque (JPEG, or PNG without alpha): only trim a plain near-white frame,
    // and only when all four corners are near-white. Keep a generous margin.
    const corners = [0, (width - 1) * 4, (height - 1) * width * 4, ((height - 1) * width + width - 1) * 4];
    if (corners.every((o) => isNearWhite(raw, o))) {
      const box = boundingBox(raw, width, height, (o) => raw[o] < 232 || raw[o + 1] < 232 || raw[o + 2] < 232);
      // A blank or nearly blank image, or content filling almost everything: leave as is.
      if (box && box.width >= width * 0.15 && box.height >= height * 0.15) {
        crop = pad(box, Math.round(Math.max(box.width, box.height) * 0.06), width, height);
      }
    }
  }
  if (crop && crop.width === width && crop.height === height) crop = null;

  try {
    let pipeline = sharp(raw, { raw: { width, height, channels: 4 } });
    if (crop) pipeline = pipeline.extract(crop);
    const { data, info: out } = await pipeline
      .resize({ width: LOGO_MAX_EDGE, height: LOGO_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer({ resolveWithObject: true });
    if (out.width < 8 || out.height < 8) throw new LogoError("too_small", "This logo is too small after trimming its empty edges.");
    return { data, width: out.width, height: out.height, hasTransparency };
  } catch (error) {
    if (error instanceof LogoError) throw error;
    throw new LogoError("unreadable", "We couldn't process this logo. Try another file.");
  }
}
