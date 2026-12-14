import { AgentError, toAgentError } from "./errors";
import {
  JewelleryAnalysisSchema,
  type ImageInput,
  type JewelleryAnalysis,
} from "./schemas";
import {
  buildMessages,
  imagePart,
  type InvokeOptions,
  type StructuredRunner,
} from "@/lib/gemini/vision-model";

export const ANALYSIS_SYSTEM_PROMPT = `You are a senior jewellery cataloguer and gemmologist for Indian jewellery brands.
You inspect a single product photograph and describe ONLY what is visibly present.

Rules:
- Identify any wearable jewellery type, including traditional Indian pieces (maang tikka, matha patti, nath, jhumka, chandbali, kada, haath phool, payal, bichiya, kamarbandh, haar, rani haar, choker, mangalsutra, temple jewellery, kundan, polki, meenakari, oxidised silver).
- Never invent hidden details (backs, clasps, engravings, hallmarks, stone counts you cannot see). If something is not visible, say so.
- Count visible gemstones only when they are clearly countable; otherwise describe the arrangement and state the count is approximate.
- Set isJewellery=false if the main subject is not wearable jewellery (e.g. a person with no clear product, a watch-only image, food, scenery, a drawing, a screenshot of text).
- Lower confidence when the image is blurry, tiny, heavily cropped, cluttered with many unrelated products, or the design cannot be seen clearly enough to reproduce faithfully.
- If several pieces form one set (e.g. necklace with matching earrings and a ring), the product is the WHOLE set: list every separate piece in setPieces, describe each piece in jewelleryDescription, designDetails and gemstoneDetails, and give every body area in wornOnBodyArea. Never drop a piece because it is smaller or at the edge of the photo.
- Annotate like a QC inspector: in detailChecklist, list the small details (stone shapes, colours and counts per motif, drops, beads, ghungroos, meenakari colours, filigree patterns, clasps and threads) with their location, so a copy can be checked item by item.
- realWorldSize: estimate how big each piece really is on a person (typical sizes for that kind of piece and construction), because the product photo is a close-up and gives no scale. Most pieces are smaller on the body than they look in a close-up; never exaggerate.
- productBox must tightly enclose every piece of jewellery (all pieces of a set) and nothing should be cut off; ignore price tags, hands and display stands where possible.
- Price tags, tag strings, barcodes, stickers, display stands and packaging are NOT part of the product: never list them as components or details.
- rejectionReason must be null when the piece is clear jewellery with adequate visibility.`;

export async function analyseJewellery(
  image: ImageInput,
  runner: StructuredRunner<JewelleryAnalysis>,
  options?: InvokeOptions,
  /** What the seller says the photo shows, e.g. "a maang tikka". A hint only. */
  sellerHint?: string | null,
): Promise<JewelleryAnalysis> {
  let raw: unknown;
  try {
    raw = await runner.invoke(
      buildMessages(ANALYSIS_SYSTEM_PROMPT, [
        {
          type: "text",
          text:
            "Analyse this uploaded product photograph and return the structured jewellery analysis." +
            (sellerHint
              ? ` The seller says it shows ${sellerHint}. Treat this as a hint only: describe what is actually visible.`
              : ""),
        },
        imagePart(image),
      ]),
      options,
    );
  } catch (error) {
    throw toAgentError(error, "analysis_failed", "Jewellery analysis");
  }

  const parsed = JewelleryAnalysisSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AgentError(
      "analysis_failed",
      "Jewellery analysis returned an invalid structure.",
      502,
      parsed.error.issues,
    );
  }
  return parsed.data;
}

/**
 * Deterministic gate applied after analysis, before any image generation.
 * Throws a 422 AgentError for non-jewellery or unclear products.
 */
export function assertGeneratable(analysis: JewelleryAnalysis, minConfidence: number): void {
  if (!analysis.isJewellery) {
    throw new AgentError(
      "not_jewellery",
      analysis.rejectionReason ||
        "The upload does not appear to contain recognisable jewellery.",
      422,
      { analysis },
    );
  }
  if (analysis.confidence < minConfidence) {
    throw new AgentError(
      "unclear_product",
      analysis.rejectionReason ||
        `The jewellery is not clear enough to reproduce reliably (confidence ${analysis.confidence.toFixed(2)}). Upload a sharper, well-lit, uncluttered product photo.`,
      422,
      { analysis },
    );
  }
}
