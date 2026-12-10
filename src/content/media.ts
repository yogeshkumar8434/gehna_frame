import type { StaticImageData } from "next/image";

import chokerAfter from "@/assets/showcase/choker-after.webp";
import chokerBefore from "@/assets/showcase/choker-before.webp";
import jhumkaAfter from "@/assets/showcase/jhumka-after.webp";
import jhumkaBefore from "@/assets/showcase/jhumka-before.webp";
import jhumkaRoyalAfter from "@/assets/showcase/jhumka-royal-after.webp";
import kadaAfter from "@/assets/showcase/kada-after.webp";
import kadaBefore from "@/assets/showcase/kada-before.webp";
import pendantAfter from "@/assets/showcase/pendant-after.webp";
import pendantBefore from "@/assets/showcase/pendant-before.webp";
import ringAfter from "@/assets/showcase/ring-after.webp";
import ringBefore from "@/assets/showcase/ring-before.webp";
import studsAfter from "@/assets/showcase/studs-after.webp";
import studsBefore from "@/assets/showcase/studs-before.webp";

/**
 * Image registry for the landing page.
 *
 * Every pair is genuine: the `after` image is the unedited output of the
 * GehnaFrame pipeline (`npm run test:agent`) run on the `before` photo.
 * The `before` photos are sample phone snapshots created for this site from
 * text prompts (`npm run showcase:befores`), not customer or third-party photos.
 *
 * HOW TO REPLACE IMAGES
 * 1. Drop the new file into `src/assets/showcase/` (JPG/PNG/WebP, ~1600px long edge).
 * 2. Update the import above (static imports give automatic blur placeholders).
 * 3. Set `provenance` honestly — it controls the caption shown on the page.
 */
export type Provenance =
  /** Produced by the GehnaFrame agent from an uploaded photo. */
  | "gehnaframe-output"
  /** The photo that was uploaded to GehnaFrame. */
  | "source-upload";

export type ShowcaseImage = {
  src: StaticImageData;
  alt: string;
  provenance: Provenance;
};

export type ShowcasePair = {
  /** Short name of the piece, e.g. "Kundan choker". */
  piece: string;
  /** Name of the GehnaFrame style that produced the `after` (see photography-styles.ts). */
  style: string;
  before: ShowcaseImage;
  after: ShowcaseImage;
};

export const showcasePairs = {
  jhumka: {
    piece: "Temple jhumkas",
    style: "Bridal Heritage",
    before: {
      src: jhumkaBefore,
      alt: "Phone photo of a pair of antique-gold temple jhumka earrings held in an open palm inside a busy jewellery shop.",
      provenance: "source-upload",
    },
    after: {
      src: jhumkaAfter,
      alt: "The same temple jhumka, with red and green stones and pearl drops, worn by a model in a maroon and gold outfit, in warm festive light.",
      provenance: "gehnaframe-output",
    },
  },
  /** Same jhumka photo as above, shot in a second style (used in the hero). */
  jhumkaRoyal: {
    piece: "Temple jhumkas",
    style: "Royal Rajasthan",
    before: {
      src: jhumkaBefore,
      alt: "Phone photo of a pair of antique-gold temple jhumka earrings held in an open palm inside a busy jewellery shop.",
      provenance: "source-upload",
    },
    after: {
      src: jhumkaRoyalAfter,
      alt: "The same temple jhumka worn by a model in a gold-bordered silk saree, in warm late-afternoon light with a carved arch shadow behind.",
      provenance: "gehnaframe-output",
    },
  },
  ring: {
    piece: "Solitaire ring",
    style: "Signature Product Studio",
    before: {
      src: ringBefore,
      alt: "Phone photo of a gold solitaire ring held between finger and thumb above a cluttered jeweller's workbench.",
      provenance: "source-upload",
    },
    after: {
      src: ringAfter,
      alt: "The same gold solitaire ring standing upright on a deep blue studio surface, lit to show the diamond and claw setting.",
      provenance: "gehnaframe-output",
    },
  },
  choker: {
    piece: "Kundan choker",
    style: "Cinematic High Jewellery",
    before: {
      src: chokerBefore,
      alt: "Phone photo of a kundan choker with emerald-green drops lying on a maroon velvet board on a shop counter, price tag attached.",
      provenance: "source-upload",
    },
    after: {
      src: chokerAfter,
      alt: "The same kundan choker worn at the collarbone with a navy velvet neckline, in dramatic low-key light.",
      provenance: "gehnaframe-output",
    },
  },
  kada: {
    piece: "Gold kadas",
    style: "Royal Rajasthan",
    before: {
      src: kadaBefore,
      alt: "Phone photo of two engraved gold kada bangles on a scratched glass shop counter beside a calculator and receipt book.",
      provenance: "source-upload",
    },
    after: {
      src: kadaAfter,
      alt: "The same engraved gold kadas worn on a hennaed wrist against warm sandstone arches.",
      provenance: "gehnaframe-output",
    },
  },
  pendant: {
    piece: "Emerald pendant",
    style: "Quiet Luxury Lifestyle",
    before: {
      src: pendantBefore,
      alt: "Phone photo of a gold chain with an emerald teardrop pendant dangling from fingers above a cluttered kitchen counter.",
      provenance: "source-upload",
    },
    after: {
      src: pendantAfter,
      alt: "The same emerald teardrop pendant resting on the collarbone above an open linen shirt, in soft natural light.",
      provenance: "gehnaframe-output",
    },
  },
  studs: {
    piece: "Diamond cluster studs",
    style: "Modern Elegant",
    before: {
      src: studsBefore,
      alt: "Phone photo of diamond cluster stud earrings in a plastic pouch on an office desk.",
      provenance: "source-upload",
    },
    after: {
      src: studsAfter,
      alt: "The same diamond cluster stud worn on the earlobe of a model in an ivory high-neck top, against a soft neutral background.",
      provenance: "gehnaframe-output",
    },
  },
} satisfies Record<string, ShowcasePair>;

export type ShowcaseId = keyof typeof showcasePairs;
