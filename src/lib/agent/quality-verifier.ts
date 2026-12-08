import { AgentError, toAgentError } from "./errors";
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
You compare a GENERATED model-wearing photograph against the ORIGINAL product reference photo.

Be sceptical and specific:
- Compare the jewellery itself part by part: silhouette, motifs, settings, gemstone colours, visible count and arrangement, metal colour/finish, proportions relative to the body.
- A check passes only if you see positive evidence. If a detail cannot be verified from the images, fail it or explain the uncertainty in the reason.
- Judge anatomy (fingers, ears, wrists, neck), skin realism, clothing appropriateness and overall commercial quality honestly.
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
  runner: StructuredRunner<QualityReport>,
  options?: InvokeOptions,
): Promise<VerificationResult> {
  let raw: unknown;
  try {
    raw = await runner.invoke(
      buildMessages(VERIFIER_SYSTEM_PROMPT, [
        {
          type: "text",
          text: `Expected product (from analysis of the reference): ${analysis.jewelleryType}; metal: ${analysis.metalColour}; gemstones: ${analysis.gemstoneDetails}; design: ${analysis.designDetails}; should be worn on: ${analysis.wornOnBodyArea}.\n\nIMAGE 1 — ORIGINAL product reference:`,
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
  return summariseReport(parsed.data);
}

/**
 * Status is derived deterministically from the individual checks — the model
 * does not get to declare an overall pass on its own.
 */
export function summariseReport(report: QualityReport): VerificationResult {
  const failedChecks = QUALITY_CHECK_KEYS.filter((key) => !report.checks[key].pass);
  return {
    status: failedChecks.length === 0 ? "passed" : "needs_review",
    report,
    failedChecks,
  };
}
