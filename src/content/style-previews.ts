import type { StaticImageData } from "next/image";
import type { Locale } from "@/i18n/config";
import { defineMessages } from "@/i18n/define";
import { commonText } from "@/i18n/messages/common";
import { showcaseText } from "@/i18n/messages/showcase";
import type { JewelleryCategoryId } from "@/lib/agent/photo-options";
import type { StyleId } from "@/lib/agent/photography-styles";
import { PHOTOGRAPHY_STYLES } from "@/lib/agent/photography-styles";
import { CATEGORY_STYLE_PREVIEWS } from "./category-style-previews";
import bridalHeritage from "@/assets/styles/bridal_heritage.webp";
import cinematicLuxury from "@/assets/styles/cinematic_luxury.webp";
import modernElegant from "@/assets/styles/modern_elegant.webp";
import quietLuxury from "@/assets/styles/quiet_luxury.webp";
import royalRajasthan from "@/assets/styles/royal_rajasthan.webp";
import signatureStudio from "@/assets/styles/signature_studio.webp";

/**
 * Example pictures shown on the style cards in /create.
 *
 * These are original AI-generated samples (text prompts only, no reference
 * photos) made with `npm run previews:styles`. They illustrate the look of a
 * style, not the customer's jewellery.
 */
export type StylePreview = {
  image: StaticImageData;
  /** Two- or three-word hint shown under the style name. */
  hint: string;
  alt: string;
};

/** English samples (the public English pages use these directly). */
export const STYLE_PREVIEWS: Record<StyleId, StylePreview> = {
  modern_elegant: {
    image: modernElegant,
    hint: "Clean & minimal",
    alt: "Example: woman in an ivory top wearing gold pearl drop earrings against a soft neutral backdrop",
  },
  royal_rajasthan: {
    image: royalRajasthan,
    hint: "Regal heritage",
    alt: "Example: woman in a maroon silk saree wearing a gold kundan choker in front of a carved sandstone arch",
  },
  bridal_heritage: {
    image: bridalHeritage,
    hint: "Wedding & festive",
    alt: "Example: smiling bride in a red and gold lehenga wearing a polki necklace and earrings, marigolds behind",
  },
  cinematic_luxury: {
    image: cinematicLuxury,
    hint: "Dramatic & bold",
    alt: "Example: woman in black wearing a diamond and emerald necklace lit dramatically against a dark background",
  },
  quiet_luxury: {
    image: quietLuxury,
    hint: "Natural & warm",
    alt: "Example: hand wearing a fine gold ring and bracelet resting on linen beside a sunny window",
  },
  signature_studio: {
    image: signatureStudio,
    hint: "Product only",
    alt: "Example: gold solitaire ring photographed on a dark stone, no model",
  },
};

const previewText = defineMessages({
  en: {
    categoryAlt: (piece: string, style: string, withModel: boolean) =>
      `Example: ${piece.toLowerCase()} photographed in the ${style} style${withModel ? "" : ", product only"}`,
  },
  hi: {
    categoryAlt: (piece: string, style: string, withModel: boolean) =>
      `उदाहरण: ${style} स्टाइल में ${piece} की फ़ोटो${withModel ? "" : ", सिर्फ़ प्रोडक्ट"}`,
  },
});

/**
 * The sample for a style in `locale`, showing the customer's chosen jewellery
 * type when there is one (a nose ring for "Nose ring", and so on).
 */
export function stylePreviewFor(category: JewelleryCategoryId | null, style: StyleId, locale: Locale): StylePreview {
  const common = commonText[locale];
  const hint = common.styles[style].hint;
  if (!category || category === "other") {
    return { image: STYLE_PREVIEWS[style].image, hint, alt: showcaseText[locale].styleAlts[style] };
  }
  return {
    image: CATEGORY_STYLE_PREVIEWS[category][style],
    hint,
    alt: previewText[locale].categoryAlt(common.categories[category].label, common.styles[style].name, PHOTOGRAPHY_STYLES[style].withModel),
  };
}
