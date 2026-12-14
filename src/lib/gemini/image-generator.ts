import { DEFAULT_PHOTO_FORMAT, PHOTO_FORMATS, type PhotoFormat } from "@/lib/agent/photo-options";
import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import type { ImageSize } from "@/lib/agent/config";
import { AgentError, isCapacityError, isTimeout, toAgentError } from "@/lib/agent/errors";
import { markAvailable, markUnavailable, orderByHealth } from "./model-health";
import { setFraming, setPiecesOf, styleBrief, type PhotographyStyle } from "@/lib/agent/photography-styles";
import type {
  GeneratedImage,
  ImageInput,
  JewelleryAnalysis,
  PhotographyPlan,
} from "@/lib/agent/schemas";
import { traceAi } from "@/lib/posthog/ai";
import { logger } from "@/lib/logger";

export interface ImageGenerationClient {
  generateContent(params: GenerateContentParameters): Promise<GenerateContentResponse>;
}

export interface ImageGenerationRequest {
  reference: ImageInput;
  /** Close-up crop of just the jewellery (object focus), when one could be made. */
  focus?: ImageInput | null;
  analysis: JewelleryAnalysis;
  plan: PhotographyPlan;
  style: PhotographyStyle;
  model: string;
  /** Tried once each, in order, if the previous model fails with a capacity/server error (429/5xx). */
  fallbackModels?: string[];
  timeoutMs: number;
  /** Output size (aspect ratio); defaults to the 4:5 catalogue frame. */
  format?: PhotoFormat;
  /** Output resolution; defaults to "1K". */
  imageSize?: ImageSize;
  /** Retries for transient failures (429/5xx) on the last model in the chain. */
  maxRetries: number;
  signal?: AbortSignal;
}

export function createImageGenerationClient(apiKey: string): ImageGenerationClient {
  return new GoogleGenAI({ apiKey }).models;
}

/**
 * Final instructions sent to the image model: the planner's custom brief,
 * followed by product-fidelity and photography guardrails derived from the
 * analysis. The guardrails are deterministic so they apply on every run.
 */
export function buildGenerationPrompt(
  analysis: JewelleryAnalysis,
  plan: PhotographyPlan,
  style: PhotographyStyle,
  format: PhotoFormat = PHOTO_FORMATS[DEFAULT_PHOTO_FORMAT],
): string {
  const pieces = setPiecesOf(analysis);
  const framing = pieces.length
    ? `- Framing: ${setFraming(pieces, true)} No full-body or wide portrait.`
    : style.framing
      ? `- Framing: ${style.framing} The jewellery is the hero. No full-body or wide portrait.`
      : "- Close-up or macro framing; the jewellery is the hero. No full-body or full-face portrait.";
  const onlyJewellery = pieces.length
    ? `- The set is the ONLY jewellery on the model: exactly these ${pieces.length} pieces, ALL of them visible (${pieces.join("; ")}), and nothing else: no extra earrings, necklace, nose ring, maang tikka, rings, bangles or watch.`
    : "- The product is the ONLY jewellery on the model: no other earrings, studs, necklace, nose ring, maang tikka, rings, bangles or watch anywhere in the frame.";
  const subject = style.withModel
    ? `- Exactly one photorealistic commercial jewellery photograph, worn by an adult Indian model on the ${analysis.wornOnBodyArea}.
${framing}
- Realistic anatomy and natural Indian skin texture; no plastic skin, heavy retouching or CGI look.
- Elegant, appropriate clothing wherever the body is visible; no unclothed or bare-body appearance.
${onlyJewellery}
- TRUE-TO-LIFE SCALE: the jewellery is worn at its real size${analysis.realWorldSize ? ` (${analysis.realWorldSize})` : ""}, in natural proportion to the model's ear, neck, face, fingers and wrist${pieces.length ? "; every piece of the set is scaled consistently with the others and with the body" : ""}. Never enlarge a piece to show detail: move the camera closer instead. Oversized jewellery looks fake and is a failure.`
    : `- Exactly one photorealistic commercial product photograph of the jewellery alone.
- NO person, model, mannequin, hands or any body part anywhere in the frame.
${pieces.length ? `- ${setFraming(pieces, false)}` : "- The whole piece in frame with comfortable margins, focus-stacked so every part is sharp."}`;

  const planLines = [
    `- Aesthetic: ${plan.aesthetic}`,
    `- ${style.withModel ? "Body area" : "Placement"}: ${plan.bodyArea}`,
    style.withModel ? `- Model styling: ${plan.modelStyling}` : null,
    `- Camera: ${plan.cameraAngle}; ${plan.cameraDistance}`,
    `- Composition (${format.aspectRatio} frame): ${plan.composition}`,
    `- Frame: ${format.frame}`,
    style.withModel ? `- Wardrobe: ${plan.wardrobe}` : null,
    `- Background: ${plan.background}`,
    `- Lighting: ${plan.lighting}`,
    `- Focus: ${plan.focusAndDepthOfField}`,
  ]
    .filter(Boolean)
    .join("\n");

  return `${plan.imagePrompt.trim()}

PHOTOGRAPHY STYLE
${styleBrief(style, pieces.length > 0)}

PHOTOGRAPHY PLAN
${planLines}${style.signature?.length ? `\n\nSTYLE SIGNATURE — all of these must be clearly visible, so the photo instantly reads as ${style.name}:\n${style.signature.map((cue) => `- ${cue}`).join("\n")}\n- None of them may cover, crop or compete with the jewellery.` : ""}

PROFESSIONAL FINISH — a high-end jewellery campaign shot, not a phone photo
- Cinematic, controlled studio lighting: a large soft key light at about 45 degrees, white bounce cards and black flags shaping clean gradient reflections along the metal edges, a small specular kicker so every stone shows its colour and fire, and a subtle rim or back light to separate the piece from the background.
- Rich but controlled contrast: clean deep shadows, no blown highlights, no muddy or flat areas; gentle light fall-off and depth that give the frame atmosphere.
- Metal looks polished and true to its colour (accurate white balance, no orange or green cast); pearls show soft lustre; enamel and meenakari colours stay exact.
- Lens: 100mm macro feel for product shots, 85-105mm for model shots; the jewellery tack sharp edge to edge (focus-stacked look), only the surroundings softly blurred.
- Retouched like a luxury catalogue: dust-free, scratch-free, no fingerprints, clean composition with breathing room; skin natural with real texture.
- Atmosphere must never hide detail: every motif, stone and drop must stay clearly readable.

PRODUCT FIDELITY — the attached images are the authoritative product reference
- Product: ${analysis.jewelleryType} — ${analysis.jewelleryDescription}
- Metal: ${analysis.metalColour}
- Gemstones: ${analysis.gemstoneDetails}
- Design: ${analysis.designDetails}
- Visible components: ${analysis.visibleComponents.join("; ") || "as shown"}${analysis.detailChecklist?.length ? `\n- DETAIL CHECKLIST — every item must be present, in the same place, with the same count and colour:\n${analysis.detailChecklist.map((item) => `  • ${item}`).join("\n")}` : ""}${pieces.length ? `\n- This is a SET of ${pieces.length} pieces and EVERY one must appear, each reproduced exactly: ${pieces.map((piece, i) => `(${i + 1}) ${piece}`).join(" ")}` : ""}
- Reproduce this exact piece and the same number of pieces (a pair stays a pair): same silhouette, proportions, motifs, settings, gemstone colours, count and arrangement, and metal colour. Do not redesign, simplify, embellish, add or remove stones, or swap the metal.
- Leave out anything that is not jewellery in the reference: price tags and their strings, barcodes, stickers, display stands, boxes, hands.
- Keep the entire important design visible and unobstructed${style.withModel ? " by hair, fabric or fingers" : ""}.

NON-NEGOTIABLES
${subject}
- Premium lighting in the chosen style, realistic reflections, gemstones and metalwork tack sharp; no artificial sparkle or starbursts.
- No text, logos, watermarks, borders, or additional jewellery competing with the product.`;
}

function extractImage(response: GenerateContentResponse): {
  data: string;
  mimeType: string;
  text?: string;
} | null {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const images = parts.filter((part) => part.inlineData?.data);
  // Thinking-capable image models can emit interim "thought" images; prefer the final one.
  const final = images.filter((part) => !part.thought).at(-1) ?? images.at(-1);
  if (!final?.inlineData?.data) return null;
  const text = parts
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join("\n")
    .trim();
  return {
    data: final.inlineData.data,
    mimeType: final.inlineData.mimeType || "image/png",
    text: text || undefined,
  };
}

/**
 * The model rejected our output settings (e.g. "Image size 2K is not supported").
 * Try the next model rather than silently lowering the requested quality.
 */
const POLICY_BLOCK = /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/i;

/** The model answered but produced no image, for a reason other than policy. */
function isEmptyAnswer(error: unknown): boolean {
  return error instanceof AgentError && error.code === "generation_failed";
}

function isUnsupportedConfigError(error: unknown): boolean {
  return error instanceof Error && /not supported|unsupported/i.test(error.message);
}

export async function generateJewelleryImage(
  request: ImageGenerationRequest,
  client: ImageGenerationClient,
): Promise<{ image: GeneratedImage; prompt: string }> {
  const prompt = buildGenerationPrompt(request.analysis, request.plan, request.style, request.format);
  const models = orderByHealth([...new Set([request.model, ...(request.fallbackModels ?? [])])]);

  let lastError: unknown;
  for (const [index, model] of models.entries()) {
    try {
      // Fail fast to the next model; only the last model retries transient errors.
      const attempts = index === models.length - 1 ? request.maxRetries + 1 : 1;
      const result = await traceAi(
        "generate_image",
        model,
        () => generateWithModel(model, attempts, prompt, request, client),
        (r) => r.usage ?? {},
      );
      markAvailable(model);
      return result;
    } catch (error) {
      lastError = error;
      if (request.signal?.aborted) break;
      // A model that is overloaded OR silent past its timeout is treated the same:
      // cool it down and move straight on to the next model in the chain.
      const unavailable = isCapacityError(error) || isTimeout(error);
      if (unavailable) markUnavailable(model);
      const hasNext = index < models.length - 1;
      if (!hasNext || !(unavailable || isUnsupportedConfigError(error) || isEmptyAnswer(error))) break;
      logger.warn("image-generator", `${model} unavailable; falling back to ${models[index + 1]}`);
    }
  }
  throw toAgentError(lastError, "generation_failed", "Image generation");
}

async function generateWithModel(
  model: string,
  attempts: number,
  prompt: string,
  request: ImageGenerationRequest,
  client: ImageGenerationClient,
): Promise<{ image: GeneratedImage; prompt: string; usage?: { inputTokens?: number; outputTokens?: number } }> {
  // API errors propagate unchanged so the caller can decide whether to fall back.
  const response = await client.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          { text: "IMAGE 1: the uploaded product photo (whole product, true proportions). It is a close-up product shot: copy the design, not its size in the frame." },
          {
            inlineData: {
              mimeType: request.reference.mimeType,
              data: request.reference.data.toString("base64"),
            },
          },
          ...(request.focus
            ? [
                { text: "IMAGE 2: a close-up of the same jewellery from IMAGE 1, for fine detail only (stones, drops, beads, engraving). Copy its details exactly; it is NOT a size reference, so never make the jewellery larger because of it." },
                { inlineData: { mimeType: request.focus.mimeType, data: request.focus.data.toString("base64") } },
              ]
            : []),
        ],
      },
    ],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
      candidateCount: 1,
      // `outputMimeType` is not supported on the Gemini API; the model's
      // returned MIME type (normally image/png) is used as-is.
      imageConfig: {
        aspectRatio: (request.format ?? PHOTO_FORMATS[DEFAULT_PHOTO_FORMAT]).aspectRatio,
        imageSize: request.imageSize ?? "2K",
      },
      abortSignal: request.signal,
      httpOptions: {
        timeout: request.timeoutMs,
        // The SDK default is 5 attempts with up to 60s backoff; keep it bounded.
        retryOptions: { attempts, initialDelay: 2, maxDelay: 10 },
      },
    },
  });

  const extracted = extractImage(response);
  if (!extracted) {
    const reason =
      response.promptFeedback?.blockReasonMessage ||
      response.promptFeedback?.blockReason ||
      response.candidates?.[0]?.finishMessage ||
      response.candidates?.[0]?.finishReason;
    // Only a policy block is final. Other empty answers (e.g. IMAGE_OTHER,
    // NO_IMAGE) are one-off model failures, so the next model gets a turn.
    const policyBlock = !!response.promptFeedback?.blockReason || (reason ? POLICY_BLOCK.test(String(reason)) : false);
    throw new AgentError(
      policyBlock ? "generation_blocked" : "generation_failed",
      reason
        ? `Gemini did not return an image (${reason}).`
        : "Gemini did not return an image. Try a clearer product photo.",
      502,
    );
  }

  return {
    prompt,
    // Token counts for AI observability (no prompt or image content is reported).
    usage: { inputTokens: response.usageMetadata?.promptTokenCount, outputTokens: response.usageMetadata?.candidatesTokenCount },
    image: {
      data: Buffer.from(extracted.data, "base64"),
      mimeType: extracted.mimeType,
      model,
      modelText: extracted.text,
    },
  };
}
