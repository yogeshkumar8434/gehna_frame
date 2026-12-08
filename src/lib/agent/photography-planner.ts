import { AgentError, toAgentError } from "./errors";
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

export const PLANNER_SYSTEM_PROMPT = `You are an award-winning commercial jewellery photographer and art director for premium Indian jewellery brands.
You plan ONE model-wearing close-up photograph for the specific product described, adapting every decision to its design, culture, scale and materials.

Non-negotiable requirements:
- The jewellery is the hero. Use close-up or macro framing. Never plan a full-body or full-face portrait; show only the body area needed to wear the piece (e.g. ring -> hand and fingers; bangle/kada -> wrist and forearm; necklace -> neck, collarbone and neckline; earring -> ear, jawline and a hint of cheek; maang tikka -> forehead hairline and parting, eyes may be cropped; nose ring -> nose and partial face profile; anklet -> ankle and foot; waist chain -> waist over a saree drape).
- Adult Indian model, realistic anatomy, natural Indian skin texture with visible pores, no plastic or airbrushed skin.
- Elegant, appropriate clothing wherever the upper body or torso is visible; never an unclothed or bare-body appearance. Wardrobe must complement, not compete with, the piece.
- Prefer a slight side angle when it improves presentation, but never hide stones, motifs or the overall silhouette.
- Premium studio lighting producing realistic metal reflections and natural gemstone brilliance; no artificial starbursts, glitter or CGI look.
- Jewellery in tack-sharp focus; shallow depth of field may soften skin and background only.
- Portrait 4:5 frame. No text, logos, watermarks, props that cover the piece, or additional jewellery that distracts from the product.

Adapt styling to the piece. Examples: heritage kundan/polki/temple pieces suit rich but restrained heritage styling (silk saree or lehenga textures, warm tones); minimalist diamond or lab-grown pieces suit modern luxury editorial styling (clean neutral palette, contemporary minimal wardrobe); gold bangles need realistic wrist placement and graceful hand positioning; oxidised silver suits earthy artisanal styling.

The imagePrompt must be a complete, self-contained photography brief (not a list of field names) that an image model can follow, and it must explicitly instruct the model to reproduce the exact jewellery from the reference photo without redesigning it.`;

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
  runner: StructuredRunner<PhotographyPlan>,
  options?: InvokeOptions,
): Promise<PhotographyPlan> {
  let raw: unknown;
  try {
    raw = await runner.invoke(
      buildMessages(PLANNER_SYSTEM_PROMPT, [
        {
          type: "text",
          text: `Plan the photograph for this product.\n\nJewellery analysis (from the reference photo):\n${analysisSummary(analysis)}\n\nThe reference product photo follows.`,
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
