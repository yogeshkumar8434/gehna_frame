import sharp from "sharp";
import { sniffImageMime } from "@/lib/agent/config";
import { GEHNAFRAME_LOGO_ASPECT, GEHNAFRAME_LOGO_FOR_DARK_BG, GEHNAFRAME_LOGO_FOR_LIGHT_BG } from "./gehnaframe-logo-svg";

/**
 * The GehnaFrame logo in the bottom-right corner of photos made with free
 * credits: one clean brand mark, nothing across the jewellery.
 *
 * The official horizontal logo (paths, so no fonts are needed on the server)
 * sits on a soft rounded plate whose tone is picked from the corner: dark ink
 * on an ivory plate over light photos, ivory ink on a dark plate over dark
 * ones, so it is always readable. (On free photos the shop's own logo moves to
 * bottom-left so the two never overlap; see the generate handler.)
 *
 * Unlike the shop logo this must never be skipped silently: on any problem it
 * THROWS, so the run fails and the free credit is refunded instead of a clean
 * photo slipping through. Format, size and colour profile are kept.
 */

/** Logo width as a share of the photo width, capped by its height as a share of the shorter side. */
const WIDTH_RATIO = 0.24;
const HEIGHT_RATIO = 0.075;
/** Distance from the photo edges, as a share of the shorter side (same as the shop logo). */
const MARGIN_RATIO = 0.03;
/** Plate padding around the logo, as a share of the logo height. */
const PAD_RATIO = 0.28;

export type WatermarkPlacement = { left: number; top: number; width: number; height: number; plate: { left: number; top: number; width: number; height: number; radius: number } };

/** Where the logo and its plate go on a W × H photo. Pure, exported for tests. */
export function watermarkPlacement(W: number, H: number): WatermarkPlacement {
  const short = Math.min(W, H);
  let width = Math.min(W * WIDTH_RATIO, short * HEIGHT_RATIO * GEHNAFRAME_LOGO_ASPECT);
  width = Math.max(width, Math.min(96, W * 0.6)); // readable on small photos
  width = Math.round(width);
  const height = Math.round(width / GEHNAFRAME_LOGO_ASPECT);
  const pad = Math.max(4, Math.round(height * PAD_RATIO));
  const margin = Math.round(short * MARGIN_RATIO);
  const plateW = width + 2 * pad;
  const plateH = height + 2 * pad;
  const plateLeft = Math.max(0, W - margin - plateW);
  const plateTop = Math.max(0, H - margin - plateH);
  return {
    left: plateLeft + pad,
    top: plateTop + pad,
    width,
    height,
    plate: { left: plateLeft, top: plateTop, width: plateW, height: plateH, radius: Math.round(plateH * 0.22) },
  };
}

const luminance = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** The overlay (plate + logo) as one SVG the size of the plate. Exported for tests. */
export function watermarkSvg(place: WatermarkPlacement, darkCorner: boolean): string {
  const { plate } = place;
  const logo = (darkCorner ? GEHNAFRAME_LOGO_FOR_DARK_BG : GEHNAFRAME_LOGO_FOR_LIGHT_BG)
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "");
  const fill = darkCorner ? "#171613" : "#F7F3EC";
  const scale = place.width / 337;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${plate.width}" height="${plate.height}" viewBox="0 0 ${plate.width} ${plate.height}">` +
    `<rect width="${plate.width}" height="${plate.height}" rx="${plate.radius}" ry="${plate.radius}" fill="${fill}" fill-opacity="0.72"/>` +
    `<g transform="translate(${place.left - plate.left} ${place.top - plate.top}) scale(${scale.toFixed(5)})">${logo}</g>` +
    `</svg>`
  );
}

const MAX_INPUT_PIXELS = 60_000_000;

/** Put the GehnaFrame logo bottom-right. Throws on any failure (see above). */
export async function applyWatermark(image: Buffer): Promise<Buffer> {
  const mime = sniffImageMime(image);
  if (!mime) throw new Error("watermark: photo is not PNG, JPEG or WebP");
  const meta = await sharp(image, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  if (!meta.width || !meta.height) throw new Error("watermark: photo size unknown");
  const swapped = (meta.orientation ?? 1) >= 5;
  const W = swapped ? meta.height : meta.width;
  const H = swapped ? meta.width : meta.height;

  const open = () => sharp(image, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).rotate();
  const place = watermarkPlacement(W, H);
  const { plate } = place;
  // Pick the plate tone from how the corner under it looks.
  const stats = await open().extract({ left: plate.left, top: plate.top, width: Math.min(plate.width, W - plate.left), height: Math.min(plate.height, H - plate.top) }).stats();
  const [r, g, b] = [stats.channels[0], stats.channels[1] ?? stats.channels[0], stats.channels[2] ?? stats.channels[0]];
  const darkCorner = luminance(r.mean, g.mean, b.mean) < 0.45;

  const overlay = await sharp(Buffer.from(watermarkSvg(place, darkCorner))).png().toBuffer();
  let out = open().composite([{ input: overlay, left: plate.left, top: plate.top }]).keepIccProfile();
  if (mime === "image/png") out = out.png({ compressionLevel: 6 });
  else if (mime === "image/jpeg") out = out.jpeg({ quality: 92, chromaSubsampling: "4:4:4" });
  else out = out.webp({ quality: 90 });
  const { data, info } = await out.toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`watermark: output size changed (${info.width}x${info.height})`);
  return data;
}
