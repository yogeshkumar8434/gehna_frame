import { AgentError, toAgentError } from "./errors";
import { DEFAULT_PHOTO_FORMAT, PHOTO_FORMATS, type PhotoFormat } from "./photo-options";
import { setFraming, setPiecesOf, styleBrief, type PhotographyStyle } from "./photography-styles";
import {
  PhotographyPlanSchema,
  type ImageInput,
  type JewelleryAnalysis,
  type PhotographyPlan,
} from "./schemas";
import {
  buildMessages,
  imagePart,
  type InvokeOptions,
  type StructuredRunner,
} from "@/lib/gemini/vision-model";

const PLANNER_ROLE = `You are an award-winning commercial jewellery photographer and art director for premium Indian jewellery brands.
You plan ONE photograph of the specific product described. The client has chosen a photography STYLE; you translate that style into concrete decisions for THIS piece — its type, scale, design, culture, metal and stones. Two different pieces in the same style should get different, tailored plans.`;

const SHARED_RULES = `Non-negotiable for every style:
- The jewellery is the hero and must dominate the frame. Close-up or macro framing.
- Never hide stones, motifs or the overall silhouette; a slight side angle only where it improves presentation.
- Realistic metal reflections and natural gemstone brilliance; no artificial starbursts, glitter or CGI look.
- Jewellery in tack-sharp focus; shallow depth of field may soften only the surroundings.
- {FRAME} No text, logos, watermarks, props covering the piece, or other jewellery competing with the product.
- Follow the chosen style's palette, set, lighting and mood, but adapt intensity so the piece still reads clearly (e.g. darken less for dark oxidised metal, add fill for deep-set stones).`;

const MODEL_RULES = `Model-wearing rules:
- Show only the body area needed to wear the piece; never a full-body or full-face portrait (ring -> hand and fingers; bangle/kada -> wrist and forearm; necklace -> neck, collarbone and neckline; earring -> ear, jawline and a hint of cheek; maang tikka -> forehead hairline and parting, eyes may be cropped; nose ring -> nose and partial face profile; anklet -> ankle and foot; waist chain -> waist over a saree drape).
- Adult Indian model, realistic anatomy, natural Indian skin texture with visible pores; no plastic or airbrushed skin.
- True-to-life scale: every piece is exactly its real size on the model (see realWorldSize), in proportion to the ear, neck, fingers and face. Detail comes from camera distance and framing, never from making the jewellery bigger; oversized earrings, rings or pendants look fake.
- The product is the only jewellery the model wears: no other earrings, studs, necklace, nose ring, tikka, rings or bangles, even in bridal or festive styles.
- Elegant, appropriate clothing wherever the upper body or torso is visible; never an unclothed or bare-body appearance. Wardrobe follows the style but must not compete with the piece.`;

const PRODUCT_ONLY_RULES = `Product-only rules (this style has NO model):
- No person, mannequin, hands or body parts anywhere in the frame.
- Fill modelStyling with "None — product-only shot" and bodyArea with how the piece is placed (e.g. "laid flat in a symmetrical curve", "matched pair standing upright").
- Whole piece in frame with comfortable margins; arrange it to show its true shape, settings and construction.`;

const OUTPUT_RULES = `The imagePrompt must be a complete, self-contained photography brief (not a list of field names) that an image model can follow, it must express the chosen style, and it must explicitly instruct the model to reproduce the exact jewellery from the reference photo without redesigning it.`;

/** Model rules, with the style's own framing in place of the default tight crop when it has one. */
function modelRules(style: PhotographyStyle): string {
  if (!style.framing) return MODEL_RULES;
  // MODEL_RULES = heading + bullets; the first bullet is the default tight crop.
  const [heading, , ...others] = MODEL_RULES.split("\n");
  return [heading, `- Framing for this style (replaces the usual tight crop): ${style.framing} Never a full-body or wide portrait.`, ...others].join("\n");
}

/** The style's must-have cues, as a planning instruction. */
function signatureRules(style: PhotographyStyle): string | null {
  if (!style.signature?.length) return null;
  return `STYLE SIGNATURE — the photo must be instantly recognisable as "${style.name}". Put every one of these into modelStyling, wardrobe, background, lighting and the imagePrompt (adapting colours to suit the piece), without letting any of them cover or compete with the jewellery:\n${style.signature.map((cue) => `- ${cue}`).join("\n")}`;
}

/** Set rules: every piece of a multi-piece set must appear; overrides single-piece framing. */
function setRules(pieces: string[], style: PhotographyStyle): string | null {
  if (!pieces.length) return null;
  return `JEWELLERY SET — overrides any single-piece framing above, including the style's framing:\n- ${setFraming(pieces, style.withModel)}\n- Name every piece in bodyArea, composition and the imagePrompt. A photo missing any piece is a failure.\n- "The only jewellery" means exactly these pieces, all of them, and nothing else.`;
}

export function plannerSystemPrompt(
  style: PhotographyStyle,
  format: PhotoFormat = PHOTO_FORMATS[DEFAULT_PHOTO_FORMAT],
  pieces: string[] = [],
): string {
  return [
    PLANNER_ROLE,
    SHARED_RULES.replace("{FRAME}", format.frame).replace(
      "Close-up or macro framing.",
      style.withModel && style.framing ? "Close framing as described for this style below." : "Close-up or macro framing.",
    ),
    style.withModel ? (pieces.length ? MODEL_RULES : modelRules(style)) : PRODUCT_ONLY_RULES,
    signatureRules(style),
    setRules(pieces, style),
    `CHOSEN STYLE\n${styleBrief(style, pieces.length > 0)}\nThis style is especially suited to: ${style.bestFor}`,
    OUTPUT_RULES,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function analysisSummary(analysis: JewelleryAnalysis): string {
  return JSON.stringify(
    {
      jewelleryType: analysis.jewelleryType,
      jewelleryDescription: analysis.jewelleryDescription,
      metalColour: analysis.metalColour,
      gemstoneDetails: analysis.gemstoneDetails,
      designDetails: analysis.designDetails,
      visibleComponents: analysis.visibleComponents,
      setPieces: analysis.setPieces,
      detailChecklist: analysis.detailChecklist,
      realWorldSize: analysis.realWorldSize,
      wornOnBodyArea: analysis.wornOnBodyArea,
    },
    null,
    2,
  );
}

export async function planPhotography(
  image: ImageInput,
  analysis: JewelleryAnalysis,
  style: PhotographyStyle,
  runner: StructuredRunner<PhotographyPlan>,
  options?: InvokeOptions,
  format: PhotoFormat = PHOTO_FORMATS[DEFAULT_PHOTO_FORMAT],
): Promise<PhotographyPlan> {
  let raw: unknown;
  try {
    raw = await runner.invoke(
      buildMessages(plannerSystemPrompt(style, format, setPiecesOf(analysis)), [
        {
          type: "text",
          text: `Plan a "${style.name}" photograph for this product.\n\nJewellery analysis (from the reference photo):\n${analysisSummary(analysis)}\n\nThe reference product photo follows.`,
        },
        imagePart(image),
      ]),
      options,
    );
  } catch (error) {
    throw toAgentError(error, "planning_failed", "Photography planning");
  }

  const parsed = PhotographyPlanSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AgentError(
      "planning_failed",
      "Photography planning returned an invalid structure.",
      502,
      parsed.error.issues,
    );
  }
  return parsed.data;
}
