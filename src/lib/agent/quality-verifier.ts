import { AgentError, toAgentError } from "./errors";
import { setPiecesOf, styleBrief, type PhotographyStyle } from "./photography-styles";
import {
  QUALITY_CHECK_KEYS,
  QualityReportSchema,
  type GeneratedImage,
  type GenerationStatus,
  type ImageInput,
  type JewelleryAnalysis,
  type QualityCheckKey,
  type QualityReport,
} from "./schemas";
import {
  buildMessages,
  imagePart,
  type InvokeOptions,
  type StructuredRunner,
} from "@/lib/gemini/vision-model";

export const VERIFIER_SYSTEM_PROMPT = `You are a strict quality-control reviewer for a premium jewellery e-commerce studio.
You compare a GENERATED photograph against the ORIGINAL product reference photo, and check it against the photography style the client chose.

Be sceptical and specific:
- Compare the jewellery itself part by part: silhouette, motifs, settings, gemstone colours, visible count and arrangement, metal colour/finish, proportions relative to the body.
- A check passes only if you see positive evidence. If a detail cannot be verified from the images, fail it or explain the uncertainty in the reason.
- Judge anatomy (fingers, ears, wrists, neck), skin realism, clothing appropriateness and overall commercial quality honestly.
- styleMatch: does the photo clearly deliver the chosen style's palette, set, lighting and mood? Fail it if the style is generic or wrong, or if the style overwhelms the jewellery.
- For PRODUCT-ONLY styles: any person, hand or body part in the frame fails commercialQuality and styleMatch; mark correctBodyArea, realisticAnatomy and appropriateClothing as pass with reason "Not applicable — product-only shot".
- Your confidence reflects how well you can see the details, not how good the image is. Visual review is not a guarantee of exact product accuracy.`;

export interface VerificationResult {
  status: GenerationStatus;
  /** Null when verification could not run (see `error`). */
  report: QualityReport | null;
  failedChecks: QualityCheckKey[];
  error?: string;
}

export async function verifyGeneratedImage(
  reference: ImageInput,
  generated: GeneratedImage,
  analysis: JewelleryAnalysis,
  style: PhotographyStyle,
  runner: StructuredRunner<QualityReport>,
  options?: InvokeOptions,
): Promise<VerificationResult> {
  let raw: unknown;
  try {
    raw = await runner.invoke(
      buildMessages(VERIFIER_SYSTEM_PROMPT, [
        {
          type: "text",
          text: `Expected product (from analysis of the reference): ${analysis.jewelleryType};${setPiecesOf(analysis).length ? ` a SET — every one of these pieces must appear (fail jewelleryRecognisable and shapePreserved if any is missing; closeFraming passes if the frame is only as wide as the set needs): ${setPiecesOf(analysis).join("; ")};` : ""} metal: ${analysis.metalColour}; gemstones: ${analysis.gemstoneDetails}; design: ${analysis.designDetails};${analysis.detailChecklist?.length ? ` detail checklist (fail gemstoneCountAndArrangement or shapePreserved for any missing or changed item): ${analysis.detailChecklist.join("; ")};` : ""} ${style.withModel ? `should be worn on: ${analysis.wornOnBodyArea}, at true life size${analysis.realWorldSize ? ` (${analysis.realWorldSize})` : ""}; fail shapePreserved if any piece is clearly oversized for the body` : "PRODUCT-ONLY shot: no person or body part should appear"}.\n\nChosen photography style:\n${styleBrief(style, setPiecesOf(analysis).length > 0)}\n\nIMAGE 1 — ORIGINAL product reference:`,
        },
        imagePart(reference),
        { type: "text", text: "IMAGE 2 — GENERATED photograph to evaluate:" },
        imagePart({ data: generated.data, mimeType: generated.mimeType }),
      ]),
      options,
    );
  } catch (error) {
    throw toAgentError(error, "verification_failed", "Quality verification");
  }

  const parsed = QualityReportSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AgentError(
      "verification_failed",
      "Quality verification returned an invalid structure.",
      502,
      parsed.error.issues,
    );
  }
  return summariseReport(parsed.data, style);
}

/** Checks about the model that do not apply to product-only styles. */
const MODEL_ONLY_CHECKS: readonly QualityCheckKey[] = ["correctBodyArea", "realisticAnatomy", "appropriateClothing"];

/**
 * Status is derived deterministically from the individual checks — the model
 * does not get to declare an overall pass on its own.
 */
export function summariseReport(report: QualityReport, style?: PhotographyStyle): VerificationResult {
  const applicable = QUALITY_CHECK_KEYS.filter((key) => style?.withModel !== false || !MODEL_ONLY_CHECKS.includes(key));
  const failedChecks = applicable.filter((key) => !report.checks[key].pass);
  return {
    status: failedChecks.length === 0 ? "passed" : "needs_review",
    report,
    failedChecks,
  };
}
