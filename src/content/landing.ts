import { Aperture, Eye, Gem, Layers, Palette, ScanSearch, type LucideIcon } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { homeText, showcaseTextHi } from "@/i18n/messages/home";
import type { StyleId } from "@/lib/agent/photography-styles";
import { showcasePairs, type ShowcaseId, type ShowcaseImage, type ShowcasePair } from "./media";

/**
 * Structure of the home page: which images go where, icons, ids. All text is
 * in src/i18n/messages/home.ts (English and Hindi); this file picks the images
 * and joins them with the text for a language.
 */

/** The style that produced each showcase `after` image (names come from common.ts). */
const PAIR_STYLE: Record<ShowcaseId, StyleId> = {
  jhumka: "bridal_heritage",
  jhumkaRoyal: "royal_rajasthan",
  ring: "signature_studio",
  choker: "cinematic_luxury",
  kada: "royal_rajasthan",
  pendant: "quiet_luxury",
  studs: "modern_elegant",
};

/** A showcase pair with its piece name, style name and alt text in `locale`. */
export function localizedPair(id: ShowcaseId, locale: Locale): ShowcasePair {
  const base = showcasePairs[id];
  const style = commonText[locale].styles[PAIR_STYLE[id]].name;
  if (locale === "en") return { ...base, style };
  const t = showcaseTextHi[id];
  return {
    piece: t.piece,
    style,
    before: { ...base.before, alt: t.before },
    after: { ...base.after, alt: t.after },
  };
}

/* ------------------------------------------------------------------ Hero */

/** Shown side by side: the phone photo that was uploaded, and what GehnaFrame made from it. */
export const HERO_PAIR: ShowcaseId = "jhumkaRoyal";

/* ------------------------------------------------------ Before / after */

export type ComparisonPair = {
  id: string;
  label: string;
  style: string;
  before: ShowcaseImage;
  after: ShowcaseImage;
};

/** Only genuine matched pairs: the `after` was generated from the `before`. */
export function comparisonPairs(locale: Locale): ComparisonPair[] {
  return (["ring", "choker", "kada", "pendant", "studs"] as const).map((id) => {
    const pair = localizedPair(id, locale);
    return { id, label: pair.piece, style: pair.style, before: pair.before, after: pair.after };
  });
}

/* -------------------------------------------------------- How it works */

/** The real example used to illustrate the three steps (same piece in every step). */
export const STEPS_PAIR: ShowcaseId = "jhumka";

/* ------------------------------------------------------------- Gallery */

export type GalleryItem =
  | { kind: "image"; image: ShowcaseImage; type: string; style: string }
  | { kind: "placeholder"; type: string; note: string };

/**
 * Six portrait tiles in a 3-column editorial grid (middle column offset).
 * Every tile is a real GehnaFrame output from `media.ts`.
 */
export function gallery(locale: Locale): GalleryItem[] {
  return (["choker", "jhumka", "kada", "ring", "pendant", "studs"] as const).map((id) => {
    const pair = localizedPair(id, locale);
    return { kind: "image" as const, image: pair.after, type: pair.piece, style: pair.style };
  });
}

/* ------------------------------------------------------ Why GehnaFrame */

/** Icons for the differentiators in home.ts `why.items`, in the same order. */
export const differentiatorIcons: LucideIcon[] = [ScanSearch, Aperture, Gem, Palette, Layers, Eye];

/**
 * The pendant image whose photography plan (from its run report) is excerpted
 * in home.ts `why.planRows`.
 */
export const PLAN_PAIR: ShowcaseId = "pendant";

/* -------------------------------------------------------- Testimonials */

export type Testimonial = {
  quote: string;
  name: string;
  brand: string;
  role: string;
  /** Optional portrait from src/assets. */
  photo?: ShowcaseImage;
};

/**
 * Add only genuine testimonials with the customer's written permission, in
 * the language the customer wrote them. While this list is empty the section
 * shows an early-access invitation.
 *
 * Example shape (do NOT publish placeholder quotes):
 * { quote: "…", name: "Full Name", brand: "Brand Name", role: "Founder" }
 */
export const testimonials: Testimonial[] = [];

/* ----------------------------------------------------------------- FAQ */

export type Faq = { question: string; answer: string };

/** English FAQ (also used by the homepage JSON-LD). Text lives in home.ts. */
export const faqs: readonly Faq[] = homeText.en.faq.items;

/* ----------------------------------------------------------- Final CTA */

export const FINAL_CTA_PAIR: ShowcaseId = "choker";
