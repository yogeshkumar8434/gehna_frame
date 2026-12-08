import { ChatGoogle } from "@langchain/google";
import { HumanMessage, SystemMessage, type BaseMessage } from "@langchain/core/messages";
import type { z } from "zod";
import type { AgentConfig } from "@/lib/agent/config";
import type { ImageInput } from "@/lib/agent/schemas";

export interface InvokeOptions {
  timeout?: number;
  signal?: AbortSignal;
}

/**
 * Minimal interface the analysis/planning/verification steps depend on.
 * Production uses a LangChain ChatGoogle structured-output runnable; tests
 * substitute a mock.
 */
export interface StructuredRunner<T> {
  invoke(messages: BaseMessage[], options?: InvokeOptions): Promise<T>;
}

/** A Gemini vision chat model bound to a Zod schema via LangChain structured output. */
export function createStructuredVisionModel<S extends z.ZodType<Record<string, unknown>>>(
  schema: S,
  name: string,
  config: AgentConfig,
  temperature: number,
): StructuredRunner<z.infer<S>> {
  const models = [...new Set([config.visionModel, ...config.visionFallbackModels])];
  // Fail fast: an overloaded model hands over to the next one immediately
  // instead of retrying with backoff. Only the last model in the chain retries.
  const [primary, ...fallbacks] = models.map((model, index) =>
    new ChatGoogle({
      model,
      apiKey: config.apiKey,
      temperature,
      maxRetries: index === models.length - 1 ? config.maxRetries : 0,
    }).withStructuredOutput<z.infer<S>>(schema, { name, method: "jsonSchema" }),
  );
  return fallbacks.length === 0 ? primary : primary.withFallbacks(fallbacks);
}

export type ImagePart = { type: "image_url"; image_url: { url: string } };

export function imagePart(image: ImageInput): ImagePart {
  return {
    type: "image_url",
    image_url: { url: `data:${image.mimeType};base64,${image.data.toString("base64")}` },
  };
}

export function buildMessages(
  system: string,
  content: Array<{ type: "text"; text: string } | ImagePart>,
): BaseMessage[] {
  return [new SystemMessage(system), new HumanMessage({ content })];
}
