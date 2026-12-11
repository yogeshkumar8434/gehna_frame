import { randomUUID } from "node:crypto";
import { telemetryContext } from "./context";
import { getPostHogServer } from "./server";
import { APP_VERSION } from "./config";

/**
 * PostHog AI observability for Gemini calls ($ai_generation events).
 *
 * Privacy: prompts, model output and customer images are NEVER sent — only
 * the model, step, latency, token counts and success/failure. PostHog
 * estimates cost from the model name and token counts where it knows the
 * model's pricing.
 */
export type AiCall = {
  /** Which step of the photoshoot: analyse | plan | generate_image | verify. */
  span: string;
  model: string;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
  isError?: boolean;
  error?: unknown;
  httpStatus?: number;
};

function statusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown; httpStatus?: unknown } | null)?.status ?? (error as { httpStatus?: unknown } | null)?.httpStatus;
  return typeof status === "number" ? status : undefined;
}

export function captureAiGeneration(call: AiCall): void {
  const ph = getPostHogServer();
  if (!ph) return;
  const { distinctId, traceId } = telemetryContext();
  try {
    ph.captureAi({
      distinctId: distinctId ?? "gehnaframe-server",
      event: "$ai_generation",
      properties: {
        $ai_trace_id: traceId ?? randomUUID(),
        $ai_span_name: call.span,
        $ai_provider: "gemini",
        $ai_model: call.model,
        $ai_latency: call.latencyMs / 1000,
        ...(call.inputTokens !== undefined ? { $ai_input_tokens: call.inputTokens } : {}),
        ...(call.outputTokens !== undefined ? { $ai_output_tokens: call.outputTokens } : {}),
        $ai_is_error: !!call.isError,
        ...(call.isError ? { $ai_error: call.error instanceof Error ? call.error.message.slice(0, 300) : "error" } : {}),
        ...(call.httpStatus ?? statusOf(call.error) ? { $ai_http_status: call.httpStatus ?? statusOf(call.error) } : {}),
        app_version: APP_VERSION,
        ...(distinctId ? {} : { $process_person_profile: false }),
      },
    });
  } catch {
    // ignore
  }
}

/** Time an AI call and report it, success or failure. Returns/throws exactly like `fn`. */
export async function traceAi<T>(
  span: string,
  model: string,
  fn: () => Promise<T>,
  usage?: (result: T) => { inputTokens?: number; outputTokens?: number },
): Promise<T> {
  const started = Date.now();
  try {
    const result = await fn();
    captureAiGeneration({ span, model, latencyMs: Date.now() - started, ...(usage ? usage(result) : {}) });
    return result;
  } catch (error) {
    // A call cancelled because another model answered first (hedging) is not an AI failure.
    const aborted = error instanceof Error && (error.name === "AbortError" || /aborted/i.test(error.message));
    if (!aborted) captureAiGeneration({ span, model, latencyMs: Date.now() - started, isError: true, error });
    throw error;
  }
}
