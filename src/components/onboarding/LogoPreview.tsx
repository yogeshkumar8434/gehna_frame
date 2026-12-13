"use client";

import Image from "next/image";
import { CATEGORY_STYLE_PREVIEWS } from "@/content/category-style-previews";
import { useLocale } from "@/i18n/LocaleProvider";
import { onboardingText } from "@/i18n/messages/onboarding";
import {
  chooseTreatment,
  logoPlacement,
  PLATE_DARK,
  PLATE_LIGHT,
  PLATE_PAD_RATIO,
  PLATE_RADIUS_RATIO,
  DEFAULT_LOGO_SIZE,
  type LogoSize,
  type LogoTreatment,
} from "@/lib/branding/placement";

/** A real sample photo (necklace, Modern Elegant), shown at the size a 2K photo is delivered at. */
const SAMPLE = CATEGORY_STYLE_PREVIEWS.necklace.modern_elegant;
const OUTPUT_LONG_EDGE = 2048;
/**
 * Mean luminance and spread of the sample's bottom-right corner (measured with
 * sharp over the logo box), so the preview picks the same treatment as the server.
 */
const SAMPLE_CORNER = { luma: 0.5, spread: 0.16 };
/** Size used for the "Your logo" placeholder before anything is uploaded (a 2:1 wordmark). */
const PLACEHOLDER = { width: 400, height: 200 };

/** Subtle entrance for the logo and a slow breathing outline for the placeholder; off with reduced motion. */
const MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .gf-logo-in { animation: gf-logo-in 600ms cubic-bezier(0.22, 1, 0.36, 1) both; }
  .gf-logo-chip { animation: gf-logo-breathe 2.8s ease-in-out infinite; }
}
@keyframes gf-logo-in { from { opacity: 0; transform: translateY(6%) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes gf-logo-breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.62; } }
`;

export type PreviewLogo = {
  src: string;
  width: number;
  height: number;
  /** Alpha-weighted luminance and coverage, if known (see logoToneFromImage). */
  tone?: { luma: number; coverage: number } | null;
};

/**
 * The example photo with the shop logo placed exactly as applyLogo() places it
 * on real photos (same maths from src/lib/branding/placement.ts, as CSS percentages).
 * Before an upload, a dashed "Your logo" chip marks the spot.
 */
export function LogoPreview({ logo, busy = false, size: logoSize = DEFAULT_LOGO_SIZE }: { logo: PreviewLogo | null; busy?: boolean; size?: LogoSize }) {
  const t = onboardingText[useLocale()].logo;
  const scale = OUTPUT_LONG_EDGE / Math.max(SAMPLE.width, SAMPLE.height);
  const W = Math.round(SAMPLE.width * scale);
  const H = Math.round(SAMPLE.height * scale);
  const size = logo ?? PLACEHOLDER;
  const place = logoPlacement(W, H, size.width, size.height, logoSize);
  const treatment: LogoTreatment = logo?.tone ? chooseTreatment(logo.tone, SAMPLE_CORNER) : "none";

  // Plate: grows the box by the padding and keeps its outer edge on the margin (as on the server).
  const padPx = treatment === "plate" ? Math.max(4, Math.round(Math.min(place.width, place.height) * PLATE_PAD_RATIO)) : 0;
  const boxW = place.width + 2 * padPx;
  const boxH = place.height + 2 * padPx;
  const plate = logo?.tone && treatment === "plate" ? (logo.tone.luma < 0.5 ? PLATE_LIGHT : PLATE_DARK) : null;
  const radius = Math.round(Math.min(boxW, boxH) * PLATE_RADIUS_RATIO);
  const pct = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <figure className="flex flex-col gap-3">
      <style href="gf-onboarding-logo" precedence="default">{MOTION_CSS}</style>
      <div
        className="relative overflow-hidden bg-cream shadow-[0_24px_60px_-30px_rgb(23_22_19/0.45)] ring-1 ring-obsidian/10"
        style={{ aspectRatio: `${SAMPLE.width} / ${SAMPLE.height}` }}
        role="img"
        aria-label={t.previewLabel}
      >
        <Image src={SAMPLE} alt="" fill sizes="(min-width: 768px) 360px, 90vw" className="object-cover" loading="eager" />
        <div
          className="absolute transition-[width,height] duration-300 ease-out motion-reduce:transition-none"
          style={{
            right: pct(place.margin, W),
            bottom: pct(place.margin, H),
            width: pct(boxW, W),
            height: pct(boxH, H),
          }}
        >
          {logo ? (
            <div
              key={logo.src}
              className={`gf-logo-in relative size-full ${busy ? "opacity-70" : ""}`}
              style={{
                padding: padPx ? `${(padPx / boxH) * 100}% ${(padPx / boxW) * 100}%` : undefined,
                background: plate ? `rgb(${plate.r} ${plate.g} ${plate.b} / ${plate.opacity})` : undefined,
                borderRadius: plate ? `${(radius / boxW) * 100}% / ${(radius / boxH) * 100}%` : undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- blob: and signed URLs, already small */}
              <img
                src={logo.src}
                alt=""
                className="size-full object-contain"
                style={
                  treatment === "shadow"
                    ? { filter: `drop-shadow(0 0 3px ${logo.tone && logo.tone.luma < 0.5 ? "rgb(247 243 236 / 0.6)" : "rgb(23 22 19 / 0.5)"})` }
                    : undefined
                }
              />
            </div>
          ) : (
            // Anchored bottom-right like the real logo; may grow a little wider than the box so the label stays on one line.
            <div className="gf-logo-chip absolute right-0 bottom-0 flex h-full min-w-full items-center justify-center rounded-[3px] border border-dashed border-ivory/90 bg-obsidian/40 px-1.5 backdrop-blur-[2px]">
              <span className="text-[0.625rem] leading-none font-semibold tracking-[0.08em] whitespace-nowrap text-ivory uppercase">
                {t.placeholderChip}
              </span>
            </div>
          )}
        </div>
      </div>
      <figcaption className="text-sm leading-relaxed text-ink-muted">{t.caption}</figcaption>
    </figure>
  );
}

/**
 * Tone of a logo image for the preview's treatment choice. Works for blob:
 * URLs (fresh uploads); returns null for cross-origin images.
 */
export function logoToneFromImage(img: HTMLImageElement): { luma: number; coverage: number } | null {
  try {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    let weight = 0;
    let sum = 0;
    for (let o = 0; o < data.length; o += 4) {
      const a = data[o + 3] / 255;
      if (!a) continue;
      weight += a;
      sum += (a * (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2])) / 255;
    }
    return { luma: weight ? sum / weight : 0.5, coverage: weight / (size * size) };
  } catch {
    return null;
  }
}
