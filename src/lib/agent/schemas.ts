import { z } from "zod";

/**
 * Structured output of the jewellery analysis step.
 * Every field describes only what is visible in the uploaded photo.
 */
export const JewelleryAnalysisSchema = z.object({
  isJewellery: z
    .boolean()
    .describe(
      "True only if the image clearly shows at least one wearable jewellery product as the main subject.",
    ),
  jewelleryType: z
    .string()
    .describe(
      "Specific jewellery type, e.g. 'choker necklace', 'kada bangle', 'jhumka earrings', 'maang tikka', 'nath nose ring', 'payal anklet', 'kamarbandh waist chain', 'solitaire ring'. Use 'unknown' if not jewellery.",
    ),
  jewelleryDescription: z
    .string()
    .describe("One or two sentences describing the visible product."),
  metalColour: z
    .string()
    .describe(
      "Visible metal colour/finish, e.g. 'yellow gold', 'rose gold', 'white gold or silver', 'oxidised silver', 'antique gold'. Use 'not visible' if unclear.",
    ),
  gemstoneDetails: z
    .string()
    .describe(
      "Visible stones: colours, cuts, approximate counts and arrangement. Say 'no visible gemstones' if none. Do not guess stone identity beyond what is visually plausible.",
    ),
  designDetails: z
    .string()
    .describe(
      "Visible design: motifs, shape, setting style (kundan, polki, prong, bezel, pavé, meenakari, filigree, temple work), symmetry and proportions.",
    ),
  visibleComponents: z
    .array(z.string())
    .describe(
      "Distinct visible parts, e.g. 'central pendant', 'two drop earrings', 'hook closure', 'pearl hangings'.",
    ),
  detailChecklist: z
    .array(z.string())
    .describe(
      "Annotation of the fine details a copy would most likely get wrong: 6 to 15 entries, each one small visible feature with WHERE it is and HOW MANY, e.g. 'centre pendant: one pear-shaped ruby in a ring of 14 white polki stones', 'each earring top: 8-petal flower with a ruby centre', 'bottom edge of necklace: row of about 30 small gold beads', 'pendant base: 9 gold ghungroo drops'. Only what is clearly visible.",
    ),
  productBox: z
    .array(z.number().int().min(0).max(1000))
    .describe(
      "Bounding box around ALL the jewellery (every piece of a set, nothing cropped) as [ymin, xmin, ymax, xmax], normalised 0-1000 to the image size.",
    ),
  setPieces: z
    .array(z.string())
    .describe(
      "Every separate wearable piece in the photo, one entry each with its type and a short identifying description, e.g. ['necklace with a ruby pendant drop', 'pair of polki drop earrings', 'cocktail ring']. One entry for a single product; a matching pair of earrings or a pair of kadas is ONE entry.",
    ),
  realWorldSize: z
    .string()
    .describe(
      "Estimated true size of each piece when worn, judged from its type and construction (the photo itself has no scale), relative to the body: e.g. 'jhumka about 4 cm long, hangs from the earlobe to about mid-jaw; choker about 3 cm deep, sits snugly at the base of the neck; ring top about 1.5 cm, no wider than the finger'. For a set, one clause per piece.",
    ),
  wornOnBodyArea: z
    .string()
    .describe(
      "Where the product is worn, e.g. 'finger', 'wrist', 'neck and collarbone', 'earlobe', 'nose', 'forehead hairline parting', 'ankle', 'waist'. For a set, every area together, e.g. 'neck, earlobes and finger'.",
    ),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe(
      "0-1 confidence that the product is identified correctly and its design is visible clearly enough to reproduce.",
    ),
  rejectionReason: z
    .string()
    .nullable()
    .describe(
      "If isJewellery is false or the product is too unclear to reproduce, explain why. Otherwise null.",
    ),
});
export type JewelleryAnalysis = z.infer<typeof JewelleryAnalysisSchema>;

/** Product-specific photography decisions made by the planner. */
export const PhotographyPlanSchema = z.object({
  aesthetic: z
    .string()
    .describe(
      "Photography aesthetic suited to this piece, e.g. 'heritage bridal editorial', 'modern minimalist luxury'.",
    ),
  modelStyling: z
    .string()
    .describe(
      "Adult Indian model styling relevant to the visible frame: skin tone, hair, makeup, nails, pose. No full portrait. For product-only styles: 'None — product-only shot'.",
    ),
  bodyArea: z
    .string()
    .describe(
      "Exact body area shown in the frame and how the piece sits on it; for product-only styles, how the piece is placed on the surface.",
    ),
  cameraAngle: z.string().describe("Camera angle, e.g. 'slight 20-degree side angle, eye level with the piece'."),
  cameraDistance: z
    .string()
    .describe("Camera distance and lens, e.g. 'macro close-up, 100mm macro lens'."),
  composition: z
    .string()
    .describe("Close-up composition and cropping for a 4:5 portrait frame."),
  wardrobe: z
    .string()
    .describe(
      "Clothing visible in frame, appropriate and elegant, never revealing; complementing but not competing with the jewellery. 'None' for product-only styles.",
    ),
  background: z.string().describe("Background and set."),
  lighting: z
    .string()
    .describe("Studio lighting setup and how it renders metal and stones realistically."),
  focusAndDepthOfField: z
    .string()
    .describe("Focus point and depth of field; the jewellery must be tack sharp."),
  rationale: z
    .string()
    .describe("Short explanation of why these choices suit this specific piece."),
  imagePrompt: z
    .string()
    .describe(
      "The complete, self-contained image-generation prompt implementing this plan, written as a photography brief.",
    ),
});
export type PhotographyPlan = z.infer<typeof PhotographyPlanSchema>;

const CheckSchema = z.object({
  pass: z.boolean(),
  reason: z.string().describe("Specific evidence for the verdict."),
});

export const QUALITY_CHECK_KEYS = [
  "jewelleryRecognisable",
  "gemstoneCountAndArrangement",
  "metalColour",
  "shapePreserved",
  "correctBodyArea",
  "sharpFocus",
  "closeFraming",
  "realisticAnatomy",
  "appropriateClothing",
  "commercialQuality",
  "styleMatch",
] as const;
export type QualityCheckKey = (typeof QUALITY_CHECK_KEYS)[number];

/** Vision-model comparison of the generated photo against the reference. */
export const QualityReportSchema = z.object({
  checks: z.object({
    jewelleryRecognisable: CheckSchema.describe(
      "Is the original piece clearly recognisable as the same product?",
    ),
    gemstoneCountAndArrangement: CheckSchema.describe(
      "Are visible gemstone count and arrangement consistent with the reference?",
    ),
    metalColour: CheckSchema.describe("Is the metal colour/finish correct?"),
    shapePreserved: CheckSchema.describe("Are overall shape and proportions preserved?"),
    correctBodyArea: CheckSchema.describe("Is it worn on the correct body area, realistically?"),
    sharpFocus: CheckSchema.describe("Is the jewellery sharply focused?"),
    closeFraming: CheckSchema.describe(
      "Is the framing a close-up with the jewellery as hero, not a full portrait?",
    ),
    realisticAnatomy: CheckSchema.describe(
      "Is anatomy realistic (fingers, ears, neck, skin texture)?",
    ),
    appropriateClothing: CheckSchema.describe(
      "Is clothing elegant and appropriate, with no bare-body appearance?",
    ),
    commercialQuality: CheckSchema.describe(
      "Does it meet premium commercial jewellery photography standards (no CGI look, no plastic skin, no fake sparkle)?",
    ),
    styleMatch: CheckSchema.describe(
      "Does the photograph deliver the chosen photography style (palette, set, lighting, mood) while keeping the jewellery the hero?",
    ),
  }),
  confidence: z
    .enum(["low", "medium", "high"])
    .describe("How confident you are in this assessment, given image detail."),
  summary: z.string().describe("Two or three sentence overall assessment."),
  issues: z.array(z.string()).describe("Concrete problems found; empty if none."),
});
export type QualityReport = z.infer<typeof QualityReportSchema>;

/**
 * passed       — every quality check passed.
 * needs_review — at least one check failed; inspect manually.
 * unverified   — image generated, but the quality check itself could not run.
 */
/** "skipped" = the quality check feature flag is off. */
export type GenerationStatus = "passed" | "needs_review" | "unverified" | "skipped";

export interface ImageInput {
  /** Raw image bytes. */
  data: Buffer;
  mimeType: string;
}

export interface GeneratedImage {
  data: Buffer;
  mimeType: string;
  model: string;
  /** Any text the image model returned alongside the image. */
  modelText?: string;
}
