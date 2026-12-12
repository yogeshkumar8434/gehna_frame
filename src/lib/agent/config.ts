import { AgentError } from "./errors";

export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/**
 * Output resolution of the generated photo (4:5). Lower is faster and cheaper:
 * "1K" ≈ 928×1152 (fast, good for testing), "2K" ≈ 1856×2304 (print/catalogue
 * quality), "4K" for the highest detail. "512" is not supported by every image
 * model; unsupported models are skipped in favour of the next fallback.
 */
export const IMAGE_SIZES = ["512", "1K", "2K", "4K"] as const;
export type ImageSize = (typeof IMAGE_SIZES)[number];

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
  /** Start the next vision model in parallel if the current one is silent this long. */
  visionHedgeAfterMs: number;
  imageTimeoutMs: number;
  /** Output resolution (GEMINI_IMAGE_SIZE). */
  imageSize: ImageSize;
  /** Feature flags (see `features` below). */
  features: {
    /**
     * Run the automated AI quality check after generation (GEHNAFRAME_FEATURE_QUALITY_CHECK).
     * Off by default for faster runs; when off, results report status "skipped".
     */
    qualityCheck: boolean;
  };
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

function booleanEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (["1", "true", "yes", "on"].includes(raw)) return true;
  if (["0", "false", "no", "off"].includes(raw)) return false;
  return fallback;
}

/** Requested output size (GEMINI_IMAGE_SIZE, default 2K). Never throws. */
export function imageSizeEnv(): ImageSize {
  const raw = process.env.GEMINI_IMAGE_SIZE?.trim().toUpperCase();
  const match = IMAGE_SIZES.find((size) => size.toUpperCase() === raw);
  // 2K is what the pricing promises; GEMINI_IMAGE_SIZE can still choose another size.
  return match ?? "2K";
}

/** The first-choice image model (GEMINI_IMAGE_MODEL). Never throws. */
export function primaryImageModel(): string {
  return process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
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
      "gemini-3-flash-preview",
      // A stronger (slower) model as last resort, never a lite one, to protect quality.
      "gemini-3.1-pro-preview",
    ]),
    // The established, generally-available model first: newer models are often
    // saturated right after launch. Newer models are fallbacks, never lite ones.
    imageModel: primaryImageModel(),
    imageFallbackModels: listEnv("GEMINI_IMAGE_FALLBACK_MODELS", [
      "gemini-3.1-flash-image",
      "gemini-nano-banana-2.1",
    ]),
    minConfidence: numberEnv("GEHNAFRAME_MIN_CONFIDENCE", 0.6),
    visionTimeoutMs: numberEnv("GEHNAFRAME_VISION_TIMEOUT_MS", 60_000),
    visionHedgeAfterMs: numberEnv("GEHNAFRAME_VISION_HEDGE_AFTER_MS", 12_000),
    // Per model attempt. A healthy model answers in ~5–20s; past this the next
    // model in the chain is tried, all within the generation budget below.
    imageTimeoutMs: numberEnv("GEHNAFRAME_IMAGE_TIMEOUT_MS", 50_000),
    imageSize: imageSizeEnv(),
    features: {
      qualityCheck: booleanEnv("GEHNAFRAME_FEATURE_QUALITY_CHECK", false),
    },
    maxRetries: numberEnv("GEHNAFRAME_MAX_RETRIES", 2),
    retryBudgetMs: {
      analysis: numberEnv("GEHNAFRAME_VISION_RETRY_BUDGET_MS", 60_000),
      planning: numberEnv("GEHNAFRAME_VISION_RETRY_BUDGET_MS", 60_000),
      generation: numberEnv("GEHNAFRAME_IMAGE_RETRY_BUDGET_MS", 150_000),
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
