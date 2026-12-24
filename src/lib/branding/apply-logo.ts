import sharp, { type OverlayOptions } from "sharp";
import { sniffImageMime } from "@/lib/agent/config";
import { chooseTreatment, logoPlacement, type LogoSize, PLATE_DARK, PLATE_LIGHT, PLATE_PAD_RATIO, PLATE_RADIUS_RATIO, type LogoTreatment } from "./placement";

export { chooseTreatment, type LogoTreatment };

/**
 * Put a shop's logo in the bottom-right corner of a photo.
 *
 * Size and position come from logoPlacement() (placement.ts). The logo is left
 * clean when it already stands out from the photo; otherwise it gets the
 * lightest help that works:
 *   - good contrast (luminance difference >= 0.35 on a calm corner): nothing
 *   - medium contrast (>= 0.18) or a busy corner: a soft halo/shadow in the
 *     opposite tone, blurred, about 35% strong
 *   - poor contrast: a faint rounded backing plate (ivory under dark logos,
 *     obsidian under light ones), with the logo moved in so the plate keeps the margin
 * Fully opaque logos (a JPEG with its own background) only get a soft shadow
 * when their tone is close to the corner's.
 *
 * Format, size and colour profile of the photo are kept (PNG -> PNG,
 * JPEG -> JPEG q92, WebP -> WebP q90). It never throws: on any problem the
 * original bytes come back unchanged and a warning is reported.
 */
export type ApplyLogoOptions = {
  /** Bottom-right by default; bottom-left on free photos, where the GehnaFrame logo takes the right corner. */
  position?: "bottom-right" | "bottom-left";
  /** Small (default), medium or large; see LOGO_SIZES in placement.ts. */
  size?: LogoSize;
  /** Where warnings go (the server passes logger.warn). Defaults to console.warn. */
  onWarning?: (message: string) => void;
};

const MAX_INPUT_PIXELS = 60_000_000;
const IVORY = { r: 247, g: 243, b: 236 };
const OBSIDIAN = { r: 23, g: 22, b: 19 };

const luminance = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** Alpha-weighted mean luminance and coverage (mean alpha, 0..1) of an RGBA buffer. */
function logoTone(raw: Buffer): { luma: number; coverage: number } {
  let weight = 0;
  let sum = 0;
  const pixels = raw.length / 4;
  for (let o = 0; o < raw.length; o += 4) {
    const a = raw[o + 3] / 255;
    if (a === 0) continue;
    weight += a;
    sum += a * luminance(raw[o], raw[o + 1], raw[o + 2]);
  }
  return { luma: weight > 0 ? sum / weight : 0.5, coverage: pixels > 0 ? weight / pixels : 0 };
}

export async function applyLogo(image: Buffer, logo: Buffer, options: ApplyLogoOptions = {}): Promise<Buffer> {
  const warn = options.onWarning ?? ((message: string) => console.warn(`[branding] ${message}`));
  try {
    const mime = sniffImageMime(image);
    if (!mime) {
      warn("applyLogo skipped: photo is not PNG, JPEG or WebP");
      return image;
    }
    const open = () => sharp(image, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).rotate();
    const meta = await sharp(image, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    if (!meta.width || !meta.height) {
      warn("applyLogo skipped: photo size unknown");
      return image;
    }
    const swapped = (meta.orientation ?? 1) >= 5;
    const W = swapped ? meta.height : meta.width;
    const H = swapped ? meta.width : meta.height;

    const logoMeta = await sharp(logo, { limitInputPixels: 4_000_000 }).metadata();
    if (!logoMeta.width || !logoMeta.height) {
      warn("applyLogo skipped: logo size unknown");
      return image;
    }
    const placed = logoPlacement(W, H, logoMeta.width, logoMeta.height, options.size);
    const leftSide = options.position === "bottom-left";
    const place = leftSide ? { ...placed, left: placed.margin } : placed;
    if (place.width < 8 || place.height < 8) {
      warn(`applyLogo skipped: photo too small (${W}x${H})`);
      return image;
    }

    const sized = await sharp(logo).ensureAlpha().resize(place.width, place.height, { fit: "fill" }).raw().toBuffer();
    const tone = logoTone(sized);
    const logoPng = await sharp(sized, { raw: { width: place.width, height: place.height, channels: 4 } }).png().toBuffer();

    // How the corner under the logo looks.
    const stats = await open().extract({ left: place.left, top: place.top, width: place.width, height: place.height }).stats();
    const [r, g, b] = [stats.channels[0], stats.channels[1] ?? stats.channels[0], stats.channels[2] ?? stats.channels[0]];
    const background = {
      luma: luminance(r.mean, g.mean, b.mean),
      spread: luminance(r.stdev, g.stdev, b.stdev),
    };
    const treatment = chooseTreatment(tone, background);
    const darkLogo = tone.luma < 0.5;

    const layers: OverlayOptions[] = [];
    let logoLeft = place.left;
    let logoTop = place.top;

    if (treatment === "plate") {
      const padPx = Math.max(4, Math.round(Math.min(place.width, place.height) * PLATE_PAD_RATIO));
      const plateW = place.width + 2 * padPx;
      const plateH = place.height + 2 * padPx;
      const plateLeft = leftSide ? place.margin : Math.max(0, W - place.margin - plateW);
      const plateTop = Math.max(0, H - place.margin - plateH);
      logoLeft = plateLeft + padPx;
      logoTop = plateTop + padPx;
      const fill = darkLogo ? PLATE_LIGHT : PLATE_DARK;
      const opacity = fill.opacity;
      const radius = Math.round(Math.min(plateW, plateH) * PLATE_RADIUS_RATIO);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${plateW}" height="${plateH}"><rect width="${plateW}" height="${plateH}" rx="${radius}" ry="${radius}" fill="rgb(${fill.r},${fill.g},${fill.b})" fill-opacity="${opacity}"/></svg>`;
      layers.push({ input: Buffer.from(svg), left: plateLeft, top: plateTop });
    } else if (treatment === "shadow") {
      const sigma = Math.max(1, Math.round(place.width * 0.015 * 10) / 10);
      const pad = Math.min(Math.ceil(sigma * 3), place.margin);
      const tint = darkLogo ? IVORY : OBSIDIAN;
      const strength = darkLogo ? 0.45 : 0.35;
      const mask = await sharp(logoPng)
        .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .extractChannel(3)
        .blur(sigma)
        .linear(strength, 0)
        .png()
        .toBuffer();
      const shadow = await sharp({
        create: { width: place.width + 2 * pad, height: place.height + 2 * pad, channels: 3, background: tint },
      })
        .joinChannel(mask)
        .png()
        .toBuffer();
      // Dark shadows fall slightly down; light halos stay centred.
      const drop = darkLogo ? 0 : Math.max(1, Math.round(sigma / 2));
      layers.push({
        input: shadow,
        left: Math.max(0, place.left - pad),
        top: Math.max(0, Math.min(H - (place.height + 2 * pad), place.top - pad + drop)),
      });
    }
    layers.push({ input: logoPng, left: logoLeft, top: logoTop });

    let out = open().composite(layers).keepIccProfile();
    if (mime === "image/png") out = out.png({ compressionLevel: 6 });
    else if (mime === "image/jpeg") out = out.jpeg({ quality: 92, chromaSubsampling: "4:4:4" });
    else out = out.webp({ quality: 90 });
    const { data, info } = await out.toBuffer({ resolveWithObject: true });
    if (info.width !== W || info.height !== H) {
      warn(`applyLogo skipped: output size changed (${info.width}x${info.height}, expected ${W}x${H})`);
      return image;
    }
    return data;
  } catch (error) {
    warn(`applyLogo skipped: ${error instanceof Error ? error.message : String(error)}`);
    return image;
  }
}
