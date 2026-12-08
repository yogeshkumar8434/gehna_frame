import { AgentError } from "./errors";

export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export interface AgentConfig {
  apiKey: string;
  visionModel: string;
  /** Vision models tried once each, in order, if the primary call fails. */
  visionFallbackModels: string[];
  imageModel: string;
  /** Image models tried once each, in order, if the primary is overloaded. */
  imageFallbackModels: string[];
  /** Analyses below this confidence are rejected as too unclear. */
  minConfidence: number;
  visionTimeoutMs: number;
  imageTimeoutMs: number;
  /** Retries for transient failures on the last model of each fallback chain. */
  maxRetries: number;
  /**
   * How long each step keeps re-trying its whole model chain while Google is
   * overloaded, before giving up. Rides out short "high demand" spikes.
   */
  retryBudgetMs: { analysis: number; planning: number; generation: number; verification: number };
}

/** Comma-separated model list; an explicitly empty variable disables fallbacks. */
function listEnv(name: string, fallback: string[]): string[] {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  return raw.split(",").map((value) => value.trim()).filter(Boolean);
}

function numberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

export function loadAgentConfig(): AgentConfig {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AgentError(
      "config_error",
      "GEMINI_API_KEY is not configured on the server.",
      500,
    );
  }
  return {
    apiKey,
    visionModel: process.env.GEMINI_VISION_MODEL || "gemini-3.8-flash",
    visionFallbackModels: listEnv("GEMINI_VISION_FALLBACK_MODELS", [
      "gemini-3.5-flash",
      // Last resort is a stronger (slower) model, never a lite one, to protect quality.
      "gemini-3.1-pro-preview",
    ]),
    imageModel: process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image",
    imageFallbackModels: listEnv("GEMINI_IMAGE_FALLBACK_MODELS", [
      "gemini-nano-banana-2.1",
      // Highest-quality image model; no lite models, to protect output quality.
      "gemini-3-pro-image",
    ]),
    minConfidence: numberEnv("GEHNAFRAME_MIN_CONFIDENCE", 0.6),
    visionTimeoutMs: numberEnv("GEHNAFRAME_VISION_TIMEOUT_MS", 45_000),
    imageTimeoutMs: numberEnv("GEHNAFRAME_IMAGE_TIMEOUT_MS", 120_000),
    maxRetries: numberEnv("GEHNAFRAME_MAX_RETRIES", 2),
    retryBudgetMs: {
      analysis: numberEnv("GEHNAFRAME_VISION_RETRY_BUDGET_MS", 60_000),
      planning: numberEnv("GEHNAFRAME_VISION_RETRY_BUDGET_MS", 60_000),
      generation: numberEnv("GEHNAFRAME_IMAGE_RETRY_BUDGET_MS", 120_000),
      // The image is already on screen by then, so don't hold the user long.
      verification: numberEnv("GEHNAFRAME_VERIFY_RETRY_BUDGET_MS", 30_000),
    },
  };
}

/** Resolve an accepted MIME type from the declared type or file extension. */
export function resolveImageMime(
  declaredType: string | undefined,
  fileName: string,
): AllowedMimeType | null {
  if (declaredType && (ALLOWED_MIME_TYPES as readonly string[]).includes(declaredType)) {
    return declaredType as AllowedMimeType;
  }
  const name = fileName.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return null;
}

/** Verify the bytes really are the claimed format (magic numbers). */
export function sniffImageMime(data: Buffer): AllowedMimeType | null {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    data.length >= 8 &&
    data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    data.length >= 12 &&
    data.subarray(0, 4).toString("ascii") === "RIFF" &&
    data.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Validate an upload before any AI call. Returns the trusted MIME type
 * (from the file contents, not the client's claim).
 */
export function validateUpload(
  data: Buffer,
  declaredType: string | undefined,
  fileName: string,
): AllowedMimeType {
  if (data.length === 0) {
    throw new AgentError("invalid_upload", "The uploaded image is empty.", 400);
  }
  if (data.length > MAX_UPLOAD_BYTES) {
    throw new AgentError(
      "file_too_large",
      `Image must be ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB or smaller.`,
      413,
    );
  }
  const declared = resolveImageMime(declaredType, fileName);
  const actual = sniffImageMime(data);
  if (!declared || !actual) {
    throw new AgentError(
      "unsupported_file_type",
      "Upload a JPEG, PNG or WebP image.",
      415,
    );
  }
  return actual;
}
