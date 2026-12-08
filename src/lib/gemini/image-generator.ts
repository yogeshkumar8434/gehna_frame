import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import { AgentError, isCapacityError, toAgentError } from "@/lib/agent/errors";
import { markAvailable, markUnavailable, orderByHealth } from "./model-health";
import type {
  GeneratedImage,
  ImageInput,
  JewelleryAnalysis,
  PhotographyPlan,
} from "@/lib/agent/schemas";

export interface ImageGenerationClient {
  generateContent(params: GenerateContentParameters): Promise<GenerateContentResponse>;
}

export interface ImageGenerationRequest {
  reference: ImageInput;
  analysis: JewelleryAnalysis;
  plan: PhotographyPlan;
  model: string;
  /** Tried once each, in order, if the previous model fails with a capacity/server error (429/5xx). */
  fallbackModels?: string[];
  timeoutMs: number;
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
): string {
  return `${plan.imagePrompt.trim()}

PHOTOGRAPHY PLAN
- Aesthetic: ${plan.aesthetic}
- Body area: ${plan.bodyArea}
- Model styling: ${plan.modelStyling}
- Camera: ${plan.cameraAngle}; ${plan.cameraDistance}
- Composition (4:5 portrait): ${plan.composition}
- Wardrobe: ${plan.wardrobe}
- Background: ${plan.background}
- Lighting: ${plan.lighting}
- Focus: ${plan.focusAndDepthOfField}

PRODUCT FIDELITY — the attached image is the authoritative product reference
- Product: ${analysis.jewelleryType} — ${analysis.jewelleryDescription}
- Metal: ${analysis.metalColour}
- Gemstones: ${analysis.gemstoneDetails}
- Design: ${analysis.designDetails}
- Visible components: ${analysis.visibleComponents.join("; ") || "as shown"}
- Reproduce this exact piece: same silhouette, proportions, motifs, settings, gemstone colours, count and arrangement, and metal colour. Do not redesign, simplify, embellish, add or remove stones, or swap the metal.
- Keep the entire important design visible and unobstructed by hair, fabric or fingers.

NON-NEGOTIABLES
- Exactly one photorealistic commercial jewellery photograph, worn by an adult Indian model on the ${analysis.wornOnBodyArea}.
- Close-up or macro framing; the jewellery is the hero. No full-body or full-face portrait.
- Realistic anatomy and natural Indian skin texture; no plastic skin, heavy retouching or CGI look.
- Elegant, appropriate clothing wherever the body is visible; no unclothed or bare-body appearance.
- Premium studio lighting, realistic reflections, gemstones and metalwork tack sharp; no artificial sparkle or starbursts.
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
function isUnsupportedConfigError(error: unknown): boolean {
  return error instanceof Error && /not supported|unsupported/i.test(error.message);
}

export async function generateJewelleryImage(
  request: ImageGenerationRequest,
  client: ImageGenerationClient,
): Promise<{ image: GeneratedImage; prompt: string }> {
  const prompt = buildGenerationPrompt(request.analysis, request.plan);
  const models = orderByHealth([...new Set([request.model, ...(request.fallbackModels ?? [])])]);

  let lastError: unknown;
  for (const [index, model] of models.entries()) {
    try {
      // Fail fast to the next model; only the last model retries transient errors.
      const attempts = index === models.length - 1 ? request.maxRetries + 1 : 1;
      const result = await generateWithModel(model, attempts, prompt, request, client);
      markAvailable(model);
      return result;
    } catch (error) {
      lastError = error;
      const capacity = isCapacityError(error);
      if (capacity) markUnavailable(model);
      const hasNext = index < models.length - 1;
      if (!hasNext || request.signal?.aborted || !(capacity || isUnsupportedConfigError(error))) break;
      console.warn(`[image-generator] ${model} unavailable; falling back to ${models[index + 1]}.`);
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
): Promise<{ image: GeneratedImage; prompt: string }> {
  // API errors propagate unchanged so the caller can decide whether to fall back.
  const response = await client.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: request.reference.mimeType,
              data: request.reference.data.toString("base64"),
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
      candidateCount: 1,
      // `outputMimeType` is not supported on the Gemini API; the model's
      // returned MIME type (normally image/png) is used as-is.
      imageConfig: { aspectRatio: "4:5", imageSize: "2K" },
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
    const blocked =
      response.promptFeedback?.blockReasonMessage ||
      response.promptFeedback?.blockReason ||
      response.candidates?.[0]?.finishMessage ||
      response.candidates?.[0]?.finishReason;
    throw new AgentError(
      blocked ? "generation_blocked" : "generation_failed",
      blocked
        ? `Gemini did not return an image (${blocked}).`
        : "Gemini did not return an image. Try a clearer product photo.",
      502,
    );
  }

  return {
    prompt,
    image: {
      data: Buffer.from(extracted.data, "base64"),
      mimeType: extracted.mimeType,
      model,
      modelText: extracted.text,
    },
  };
}
