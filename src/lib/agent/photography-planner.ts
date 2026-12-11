import { AgentError, toAgentError } from "./errors";
import { DEFAULT_PHOTO_FORMAT, PHOTO_FORMATS, type PhotoFormat } from "./photo-options";
import { styleBrief, type PhotographyStyle } from "./photography-styles";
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
- Elegant, appropriate clothing wherever the upper body or torso is visible; never an unclothed or bare-body appearance. Wardrobe follows the style but must not compete with the piece.`;

const PRODUCT_ONLY_RULES = `Product-only rules (this style has NO model):
- No person, mannequin, hands or body parts anywhere in the frame.
- Fill modelStyling with "None — product-only shot" and bodyArea with how the piece is placed (e.g. "laid flat in a symmetrical curve", "matched pair standing upright").
- Whole piece in frame with comfortable margins; arrange it to show its true shape, settings and construction.`;

const OUTPUT_RULES = `The imagePrompt must be a complete, self-contained photography brief (not a list of field names) that an image model can follow, it must express the chosen style, and it must explicitly instruct the model to reproduce the exact jewellery from the reference photo without redesigning it.`;

export function plannerSystemPrompt(style: PhotographyStyle, format: PhotoFormat = PHOTO_FORMATS[DEFAULT_PHOTO_FORMAT]): string {
  return [
    PLANNER_ROLE,
    SHARED_RULES.replace("{FRAME}", format.frame),
    style.withModel ? MODEL_RULES : PRODUCT_ONLY_RULES,
    `CHOSEN STYLE\n${styleBrief(style)}\nThis style is especially suited to: ${style.bestFor}`,
    OUTPUT_RULES,
  ].join("\n\n");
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
      buildMessages(plannerSystemPrompt(style, format), [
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
