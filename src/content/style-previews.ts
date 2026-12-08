import type { StaticImageData } from "next/image";
import type { StyleId } from "@/lib/agent/photography-styles";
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
