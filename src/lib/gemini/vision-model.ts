import { ChatGoogle } from "@langchain/google";
import { HumanMessage, SystemMessage, type BaseMessage } from "@langchain/core/messages";
import type { Runnable } from "@langchain/core/runnables";
import { isCapacityError } from "@/lib/agent/errors";
import { markAvailable, markUnavailable, orderByHealth } from "./model-health";
import type { z } from "zod";
import type { AgentConfig } from "@/lib/agent/config";
import type { ImageInput } from "@/lib/agent/schemas";
import { traceAi } from "@/lib/posthog/ai";

export interface InvokeOptions {
  /** Caller cancellation (e.g. the user closed the page). */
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
  const entries = models.map((model) => ({
    model,
    // No SDK-level retries: the hedged chain and the step's retry budget
    // handle overload far faster than per-model backoff.
    runnable: new ChatGoogle({ model, apiKey: config.apiKey, temperature, maxRetries: 0 })
      .withStructuredOutput<z.infer<S>>(schema, { name, method: "jsonSchema" }),
  }));
  return hedgedChain(entries, {
    timeoutMs: config.visionTimeoutMs,
    hedgeAfterMs: config.visionHedgeAfterMs,
    span: name,
  });
}

export interface ChainEntry<T> {
  model: string;
  runnable: Runnable<BaseMessage[], T>;
}

function isTimeoutOrCapacity(error: unknown): boolean {
  if (isCapacityError(error)) return true;
  return error instanceof Error && (error.name === "TimeoutError" || /timeout|timed out|deadline/i.test(error.message));
}

/**
 * Call vision models with hedging, so one overloaded model cannot stall a step:
 *
 * - Models are tried in preference order, but recently overloaded models are
 *   moved to the back (see model-health.ts).
 * - If the current model has not answered within `hedgeAfterMs`, the next
 *   model is started in parallel; a failure starts the next one immediately.
 * - The first successful answer wins and the other calls are cancelled.
 * - Each call has its OWN time limit (a shared limit would cancel the
 *   fallbacks as soon as the primary hung).
 *
 * Vision calls are cheap, so an occasional duplicate call is an acceptable
 * price for not making users wait on a hung model.
 */
export function hedgedChain<T>(
  entries: ChainEntry<T>[],
  options: { timeoutMs: number; hedgeAfterMs: number; /** AI observability step name. */ span?: string },
): StructuredRunner<T> {
  return {
    invoke: (messages, invokeOptions) =>
      new Promise<T>((resolve, reject) => {
        const callerSignal = invokeOptions?.signal;
        const order = orderByHealth(entries.map((entry) => entry.model));
        const queue = order.map((model) => entries.find((entry) => entry.model === model)!);
        const controllers: AbortController[] = [];
        let launched = 0;
        let failures = 0;
        let settled = false;
        let lastError: unknown;
        let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

        const settle = (outcome: () => void) => {
          if (settled) return;
          settled = true;
          clearTimeout(hedgeTimer);
          callerSignal?.removeEventListener("abort", onCallerAbort);
          for (const controller of controllers) controller.abort();
          outcome();
        };
        const onCallerAbort = () => settle(() => reject(callerSignal?.reason ?? new Error("aborted")));

        const launch = () => {
          if (settled || launched >= queue.length) return;
          const { model, runnable } = queue[launched++];
          const controller = new AbortController();
          controllers.push(controller);
          clearTimeout(hedgeTimer);
          hedgeTimer = setTimeout(launch, options.hedgeAfterMs);

          const signal = callerSignal ? AbortSignal.any([callerSignal, controller.signal]) : controller.signal;
          const call = () => runnable.invoke(messages, { signal, timeout: options.timeoutMs });
          (options.span ? traceAi(options.span, model, call) : call()).then(
            (value) => {
              markAvailable(model);
              settle(() => resolve(value));
            },
            (error: unknown) => {
              if (settled) return; // a loser cancelled after another model won
              lastError = error;
              failures += 1;
              if (isTimeoutOrCapacity(error)) markUnavailable(model);
              if (failures === queue.length) settle(() => reject(lastError));
              else launch();
            },
          );
        };

        if (callerSignal?.aborted) return reject(callerSignal.reason ?? new Error("aborted"));
        callerSignal?.addEventListener("abort", onCallerAbort, { once: true });
        launch();
      }),
  };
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
