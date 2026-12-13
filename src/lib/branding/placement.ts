/**
 * Where a shop logo goes on a photo. Pure maths, client-safe: the server
 * composites with these numbers (apply-logo.ts) and the onboarding preview
 * positions its CSS overlay with the same numbers, so what people see while
 * setting up is what their photos get.
 *
 * The logo fits inside a box in the bottom-right corner. For an image W x H
 * (S = the shorter side) and a logo with aspect a = w0 / h0:
 *   margin  m = round(3% of S)
 *   box       = (LOGO_SIZES[size].width x W) by (LOGO_SIZES[size].height x S)
 *   width   w = min(box width, box height x a),  height h = w / a
 *   left = W - m - w,  top = H - m - h
 * So a wide wordmark is limited by width and a square or tall mark by height,
 * and both read as the same visual weight. "small" is the default: a brand
 * signature, never a watermark that competes with the jewellery.
 */
export const LOGO_SIZE_IDS = ["small", "medium", "large"] as const;
export type LogoSize = (typeof LOGO_SIZE_IDS)[number];
export const DEFAULT_LOGO_SIZE: LogoSize = "small";
export const LOGO_SIZES: Record<LogoSize, { width: number; height: number }> = {
  small: { width: 0.11, height: 0.065 },
  medium: { width: 0.15, height: 0.09 },
  large: { width: 0.2, height: 0.12 },
};
export const LOGO_MARGIN_RATIO = 0.03;
/** Below this the logo would be unreadable: on small photos its longer side gets at least this many pixels. */
export const LOGO_MIN_WIDTH_PX = 48;

export function isLogoSize(value: unknown): value is LogoSize {
  return typeof value === "string" && (LOGO_SIZE_IDS as readonly string[]).includes(value);
}

export type LogoPlacement = {
  left: number;
  top: number;
  width: number;
  height: number;
  margin: number;
};

export function logoPlacement(
  imageWidth: number,
  imageHeight: number,
  logoWidth: number,
  logoHeight: number,
  size: LogoSize = DEFAULT_LOGO_SIZE,
): LogoPlacement {
  const W = Math.max(1, Math.round(imageWidth));
  const H = Math.max(1, Math.round(imageHeight));
  const aspect = logoWidth > 0 && logoHeight > 0 ? logoWidth / logoHeight : 1;
  const shorter = Math.min(W, H);
  const margin = Math.round(shorter * LOGO_MARGIN_RATIO);
  const box = LOGO_SIZES[isLogoSize(size) ? size : DEFAULT_LOGO_SIZE];

  let width = Math.min(W * box.width, shorter * box.height * aspect);
  let height = width / aspect;
  // Tiny photos: scale up so the logo's longer side is still readable (never past 30% of the photo).
  const longest = Math.max(width, height);
  if (longest < LOGO_MIN_WIDTH_PX) {
    const scale = Math.min(LOGO_MIN_WIDTH_PX, shorter * 0.3) / longest;
    width *= scale;
    height *= scale;
  }
  // Never wider/taller than the space inside the margins.
  if (height > H - 2 * margin) {
    height = H - 2 * margin;
    width = height * aspect;
  }
  width = Math.max(1, Math.min(Math.round(width), W - 2 * margin));
  height = Math.max(1, Math.round(height));
  return { left: W - margin - width, top: H - margin - height, width, height, margin };
}

/** The same placement as CSS percentages of the image box (for a preview overlay). */
export function logoPlacementPercent(imageWidth: number, imageHeight: number, logoWidth: number, logoHeight: number, size: LogoSize = DEFAULT_LOGO_SIZE) {
  const p = logoPlacement(imageWidth, imageHeight, logoWidth, logoHeight, size);
  return {
    right: (p.margin / imageWidth) * 100,
    bottom: (p.margin / imageHeight) * 100,
    width: (p.width / imageWidth) * 100,
    height: (p.height / imageHeight) * 100,
  };
}

export type LogoTreatment = "none" | "shadow" | "plate";

/** Backing plate: padding around the logo and corner radius, as fractions of the logo's / plate's shorter side. */
export const PLATE_PAD_RATIO = 0.14;
export const PLATE_RADIUS_RATIO = 0.12;
/** Plate colours: ivory under dark logos, obsidian under light ones. */
export const PLATE_LIGHT = { r: 247, g: 243, b: 236, opacity: 0.78 };
export const PLATE_DARK = { r: 23, g: 22, b: 19, opacity: 0.55 };

/**
 * How much help a logo needs to stay readable over the photo corner under it.
 * `logo.luma` is its alpha-weighted mean luminance (0..1), `coverage` its mean
 * alpha; `background.luma`/`spread` are the corner's mean and spread.
 */
export function chooseTreatment(logo: { luma: number; coverage: number }, background: { luma: number; spread: number }): LogoTreatment {
  const diff = Math.abs(logo.luma - background.luma);
  // Fully opaque logos (their own background) only need a shadow when they melt into the corner.
  if (logo.coverage > 0.97) return diff < 0.12 ? "shadow" : "none";
  if (diff >= 0.35 && background.spread < 0.18) return "none";
  if (diff >= 0.18) return "shadow";
  return "plate";
}
