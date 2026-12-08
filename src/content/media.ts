import type { StaticImageData } from "next/image";

import haarAfter from "@/assets/showcase/haar-necklace-after.jpg";
import haarBefore from "@/assets/showcase/haar-necklace-before.jpg";
import jhumkaAfter from "@/assets/showcase/jhumka-earrings-after.jpg";
import pendantAfter from "@/assets/showcase/pendant-necklace-after.jpg";
import pendantBefore from "@/assets/showcase/pendant-necklace-before.jpg";
import ringAfter from "@/assets/showcase/solitaire-ring-after.jpg";

/**
 * Image registry for the landing page.
 *
 * HOW TO REPLACE IMAGES
 * 1. Drop the new file into `src/assets/showcase/` (JPG/PNG/WebP, ~1600px long edge).
 * 2. Update the import above (static imports give automatic blur placeholders).
 * 3. Set `provenance` honestly — it controls the caption shown on the page.
 *
 * IMPORTANT: the current `before` photos were test uploads sourced from the web.
 * Replace them (and their generated `after` images) with jewellery you own or
 * have permission to use before publishing this site.
 */
export type Provenance =
  /** Produced by the GehnaFrame agent from an uploaded photo. */
  | "gehnaframe-output"
  /** The original photo that was uploaded to GehnaFrame. */
  | "source-upload";

export type ShowcaseImage = {
  src: StaticImageData;
  alt: string;
  provenance: Provenance;
};

export const showcase = {
  jhumka: {
    src: jhumkaAfter,
    alt: "Close-up profile of a model wearing an ornate yellow-gold jhumka earring with ruby accents and pearl drops, against a softly blurred burgundy and antique-gold backdrop.",
    provenance: "gehnaframe-output",
  },
  haar: {
    src: haarAfter,
    alt: "A traditional Kundan haar necklace with a floral polki pendant, ruby accents and green bead drops, worn at the collarbone with an emerald silk blouse.",
    provenance: "gehnaframe-output",
  },
  haarBefore: {
    src: haarBefore,
    alt: "Original phone photo of the same Kundan haar necklace held in a hand in a shop.",
    provenance: "source-upload",
  },
  pendant: {
    src: pendantAfter,
    alt: "A delicate gold cloud pendant with teal gemstone raindrops resting on the collarbone, above a champagne cowl-neck top.",
    provenance: "gehnaframe-output",
  },
  pendantBefore: {
    src: pendantBefore,
    alt: "Original phone photo of the same cloud pendant necklace hanging over a hand.",
    provenance: "source-upload",
  },
  ring: {
    src: ringAfter,
    alt: "A yellow-gold solitaire ring with an organic split-shank setting, worn on a hand resting against warm beige linen.",
    provenance: "gehnaframe-output",
  },
} satisfies Record<string, ShowcaseImage>;
