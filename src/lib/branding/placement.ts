/**
 * Where a shop logo goes on a photo. Pure maths, client-safe: the server
 * composites with these numbers (apply-logo.ts) and the onboarding preview
 * positions its CSS overlay with the same numbers, so what people see while
 * setting up is what their photos get.
 *
 * For an image W x H (S = the shorter side) and a logo w0 x h0:
 *   margin  m  = round(3.5% of S)
 *   width   w  = clamp(16% of W, min 96 px, max 22% of W)   (the max wins on tiny images)
 *   height  h  = w * h0 / w0
 *   if h > 16% of S (tall or square logo on a wide photo): h = 16% of S, w = h * w0 / h0
 *   left = W - m - w,  top = H - m - h                       (bottom-right corner)
 */
export const LOGO_WIDTH_RATIO = 0.16;
export const LOGO_MAX_WIDTH_RATIO = 0.22;
export const LOGO_MIN_WIDTH_PX = 96;
export const LOGO_MAX_HEIGHT_RATIO = 0.16;
export const LOGO_MARGIN_RATIO = 0.035;

export type LogoPlacement = {
  left: number;
  top: number;
  width: number;
  height: number;
  margin: number;
};

export function logoPlacement(imageWidth: number, imageHeight: number, logoWidth: number, logoHeight: number): LogoPlacement {
  const W = Math.max(1, Math.round(imageWidth));
  const H = Math.max(1, Math.round(imageHeight));
  const aspect = logoWidth > 0 && logoHeight > 0 ? logoWidth / logoHeight : 1;
  const shorter = Math.min(W, H);
  const margin = Math.round(shorter * LOGO_MARGIN_RATIO);

  let width = Math.min(Math.max(W * LOGO_WIDTH_RATIO, LOGO_MIN_WIDTH_PX), W * LOGO_MAX_WIDTH_RATIO);
  let height = width / aspect;
  const maxHeight = shorter * LOGO_MAX_HEIGHT_RATIO;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspect;
  }
  // Never wider/taller than the space inside the margins.
  width = Math.max(1, Math.min(Math.round(width), W - 2 * margin));
  height = Math.max(1, Math.min(Math.round(height), H - 2 * margin));
  return { left: W - margin - width, top: H - margin - height, width, height, margin };
}

/** The same placement as CSS percentages of the image box (for a preview overlay). */
export function logoPlacementPercent(imageWidth: number, imageHeight: number, logoWidth: number, logoHeight: number) {
  const p = logoPlacement(imageWidth, imageHeight, logoWidth, logoHeight);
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
