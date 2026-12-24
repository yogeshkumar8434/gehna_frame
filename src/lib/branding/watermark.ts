import sharp from "sharp";
import { sniffImageMime } from "@/lib/agent/config";

/**
 * The visible "GEHNAFRAME" watermark on photos made with free credits.
 *
 * Drawn from stroke paths, not <text>: the production image (Alpine) has no
 * fonts, so text would render as nothing. Two layers, each a white stroke over
 * a soft dark outline so it stays readable on light and dark photos:
 *   - the word repeated diagonally across the whole photo (hard to crop out)
 *   - a stronger "GEHNAFRAME · FREE" band along the bottom edge
 *
 * Unlike the shop logo this must never be skipped silently: on any problem it
 * THROWS, so the run fails and the free credit is refunded instead of a clean
 * photo slipping through. Format, size and colour profile are kept.
 */

/** Glyphs on a 10 × 14 grid (stroke paths, round caps). Only the letters we need. */
const GLYPHS: Record<string, string> = {
  G: "M9 3.2A5 6 0 1 0 9.4 10.4V8H6",
  E: "M9 1H1V13H9M1 7H7",
  H: "M1 1V13M9 1V13M1 7H9",
  N: "M1 13V1L9 13V1",
  A: "M1 13L5 1L9 13M2.4 9H7.6",
  F: "M9 1H1V13M1 7H7",
  R: "M1 13V1H5.5A3 3 0 0 1 5.5 7H1M5 7L9 13",
  M: "M1 13V1L5 8.5L9 1V13",
  // Others: centred dot, space.
  "·": "M5 7L5 7",
  " ": "",
};
const ADVANCE = 13;
const GLYPH_H = 14;

/** One line of text as a single path in glyph units (x from 0, y 0..14). Returns [path, width]. */
export function textPath(text: string): [string, number] {
  let d = "";
  let x = 0;
  for (const char of text.toUpperCase()) {
    const glyph = GLYPHS[char];
    if (glyph === undefined) throw new Error(`watermark: no glyph for "${char}"`);
    if (glyph) {
      // Shift every absolute coordinate by x (commands only use absolute coords).
      d += glyph.replace(/([MLHVA])([^MLHVA]*)/g, (_m, cmd: string, args: string) => {
        const nums = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
        if (cmd === "H") return `H${nums[0] + x}`;
        if (cmd === "V") return `V${nums[0]}`;
        if (cmd === "A") {
          const [rx, ry, rot, large, sweep, ax, ay] = nums;
          return `A${rx} ${ry} ${rot} ${large} ${sweep} ${ax + x} ${ay}`;
        }
        const out: number[] = [];
        for (let i = 0; i < nums.length; i += 2) out.push(nums[i] + x, nums[i + 1]);
        return `${cmd}${out.join(" ")}`;
      });
    }
    x += ADVANCE;
  }
  return [d, x - (ADVANCE - 10)];
}

const WORD = "GEHNAFRAME";
const BAND = "GEHNAFRAME · FREE";

/** Strokes: dark halo first, then white on top. */
function strokeText(d: string, unit: number, whiteOpacity: number, haloOpacity: number): string {
  const w = Math.max(1, 1.5 * unit);
  return (
    `<path d="${d}" fill="none" stroke="#171613" stroke-opacity="${haloOpacity}" stroke-width="${w * 2.2}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="${whiteOpacity}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

/** The overlay as an SVG the size of the photo. Exported for tests. */
export function watermarkSvg(width: number, height: number): string {
  const short = Math.min(width, height);
  const [word, wordW] = textPath(WORD);
  const [band, bandW] = textPath(BAND);

  // Diagonal tiles: the word is ~1/4 of the short side, rows ~1/4 apart.
  const tileScale = (short * 0.26) / wordW;
  const tileW = wordW * tileScale;
  const gapX = tileW * 0.55;
  const gapY = GLYPH_H * tileScale * 4.2;
  const diag = Math.hypot(width, height);
  const tiles: string[] = [];
  let row = 0;
  for (let y = -diag / 2; y < diag / 2; y += gapY, row++) {
    const offset = row % 2 ? (tileW + gapX) / 2 : 0;
    for (let x = -diag / 2 - offset; x < diag / 2; x += tileW + gapX) {
      tiles.push(`<g transform="translate(${(x + width / 2).toFixed(1)} ${(y + height / 2).toFixed(1)}) scale(${tileScale.toFixed(4)})">${strokeText(word, 1, 0.34, 0.16)}</g>`);
    }
  }

  // Bottom band, ~60% of the width, on a translucent dark strip.
  const bandScale = Math.min((width * 0.6) / bandW, (short * 0.055) / GLYPH_H);
  const bandTextW = bandW * bandScale;
  const bandH = GLYPH_H * bandScale * 2.2;
  const bandY = height - bandH;
  const textX = (width - bandTextW) / 2;
  const textY = bandY + (bandH - GLYPH_H * bandScale) / 2;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<g transform="rotate(-30 ${width / 2} ${height / 2})">${tiles.join("")}</g>` +
    `<rect x="0" y="${bandY.toFixed(1)}" width="${width}" height="${bandH.toFixed(1)}" fill="#171613" fill-opacity="0.55"/>` +
    `<g transform="translate(${textX.toFixed(1)} ${textY.toFixed(1)}) scale(${bandScale.toFixed(4)})">${strokeText(band, 1, 0.95, 0)}</g>` +
    `</svg>`
  );
}

const MAX_INPUT_PIXELS = 60_000_000;

/** Burn the watermark into the photo. Throws on any failure (see above). */
export async function applyWatermark(image: Buffer): Promise<Buffer> {
  const mime = sniffImageMime(image);
  if (!mime) throw new Error("watermark: photo is not PNG, JPEG or WebP");
  const meta = await sharp(image, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  if (!meta.width || !meta.height) throw new Error("watermark: photo size unknown");
  const swapped = (meta.orientation ?? 1) >= 5;
  const W = swapped ? meta.height : meta.width;
  const H = swapped ? meta.width : meta.height;

  const overlay = await sharp(Buffer.from(watermarkSvg(W, H))).png().toBuffer();
  let out = sharp(image, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).rotate().composite([{ input: overlay, left: 0, top: 0 }]).keepIccProfile();
  if (mime === "image/png") out = out.png({ compressionLevel: 6 });
  else if (mime === "image/jpeg") out = out.jpeg({ quality: 92, chromaSubsampling: "4:4:4" });
  else out = out.webp({ quality: 90 });
  const { data, info } = await out.toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`watermark: output size changed (${info.width}x${info.height})`);
  return data;
}
