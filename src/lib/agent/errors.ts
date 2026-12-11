import { logger } from "@/lib/logger";

export type AgentErrorCode =
  | "config_error"
  | "invalid_upload"
  | "invalid_style"
  | "unsupported_file_type"
  | "file_too_large"
  | "not_jewellery"
  | "unclear_product"
  | "analysis_failed"
  | "planning_failed"
  | "generation_failed"
  | "generation_blocked"
  | "verification_failed"
  | "model_overloaded"
  | "timeout";

/** Shown to end users when Google's models stay overloaded past the retry budget. */
export const OVERLOADED_MESSAGE =
  "Our AI photographer is very busy right now. Please try again in a minute.";

export class AgentError extends Error {
  constructor(
    readonly code: AgentErrorCode,
    message: string,
    readonly httpStatus: number,
    /** Extra, client-safe context (e.g. the analysis that caused a rejection). */
    readonly details?: unknown,
    /** True for transient provider failures (overload, 5xx, timeout) worth retrying. */
    readonly retryable = false,
  ) {
    super(message);
    this.name = "AgentError";
  }
}

/** The request ran out of time (our timeout or the SDK's), not a user cancel. */
export function isTimeout(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "TimeoutError" ||
    error.name === "AbortError" ||
    /timed? ?out|aborted/i.test(error.message)
  );
}

/** 429 / 5xx / "high demand": the provider is overloaded, so retrying later may succeed. */
export function isCapacityError(error: unknown): boolean {
  if (error instanceof AgentError) return error.code === "model_overloaded";
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === "number") return status === 429 || status >= 500;
  return (
    error instanceof Error &&
    /"code":\s*(429|5\d\d)|high demand|overloaded|unavailable|resource.?exhausted|\b(429|500|502|503|504)\b/i.test(
      error.message,
    )
  );
}

/** Remove the API key and trim provider error bodies to a single readable line. */
export function sanitiseErrorMessage(error: unknown): string {
  let message = error instanceof Error ? error.message : String(error);
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) message = message.replaceAll(apiKey, "[redacted]");
  message = message.replace(/key=[A-Za-z0-9_-]+/g, "key=[redacted]");

  try {
    const parsed = JSON.parse(message) as { error?: { message?: string } };
    const inner = parsed.error?.message?.split("\n")[0]?.trim();
    if (inner) return inner;
  } catch {
    // Not JSON — fall through.
  }
  return message.trim().slice(0, 500) || "Unknown error.";
}

/** Wrap an unknown failure from a pipeline step in a typed, client-safe AgentError. */
export function toAgentError(
  error: unknown,
  code: AgentErrorCode,
  step: string,
): AgentError {
  if (error instanceof AgentError) return error;
  if (isTimeout(error)) {
    return new AgentError("timeout", `${step} timed out. Please try again.`, 504, undefined, true);
  }
  if (isCapacityError(error)) {
    logger.warn("agent", `${step}: provider overloaded (${sanitiseErrorMessage(error)})`);
    return new AgentError("model_overloaded", OVERLOADED_MESSAGE, 503, undefined, true);
  }
  return new AgentError(code, `${step} failed: ${sanitiseErrorMessage(error)}`, 502);
}
