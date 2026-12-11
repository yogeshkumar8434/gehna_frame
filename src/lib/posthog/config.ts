/**
 * PostHog configuration shared by the browser and the server.
 *
 * Everything here is safe to ship to the browser: the project token is a
 * public, write-only ingestion key. Personal API keys never belong here.
 *
 * PostHog is OFF unless NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is set, and it stays
 * off in development unless NEXT_PUBLIC_POSTHOG_DEV=true. The app works the
 * same with or without it.
 */

export const POSTHOG_TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim() ?? "";

/** Ingestion host (US: https://us.i.posthog.com, EU: https://eu.i.posthog.com). */
export const POSTHOG_HOST = (process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com").replace(/\/+$/, "");

/** The PostHog app (used for toolbar links). */
export const POSTHOG_UI_HOST = /(^|\/\/)eu\./.test(POSTHOG_HOST) ? "https://eu.posthog.com" : "https://us.posthog.com";

/** Send local development data too (off by default so local runs never pollute production stats). */
export const POSTHOG_DEV = process.env.NEXT_PUBLIC_POSTHOG_DEV === "true";

/** Release id attached to every event and exception (the git SHA in production images). */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "dev";

/** Only these hostnames send browser data, so previews and local production builds stay out of the stats. */
export const TRACKED_HOSTNAMES = ["gehnaframe.in", "www.gehnaframe.in"];

/**
 * Heatmap data is sent from every page except /admin (it's free to ingest).
 * On the free plan PostHog keeps heatmaps for 3 pages, chosen in PostHog
 * (Heatmaps → settings), so the pages can be changed there without a deploy.
 * Recommended: "/", "/ai-jewellery-photoshoot", "/sign-up".
 */
export const HEATMAP_EXCLUDED_PREFIXES = ["/admin"] as const;

export function posthogConfigured(): boolean {
  return POSTHOG_TOKEN.length > 0 && (process.env.NODE_ENV === "production" || POSTHOG_DEV);
}

export function appEnvironment(): "production" | "development" | "test" {
  if (process.env.NODE_ENV === "test") return "test";
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

/**
 * Query parameters that can carry secrets or personal data (auth and reset
 * tokens, OAuth codes, payment ids, presigned-URL signatures, email addresses).
 */
const SENSITIVE_PARAM = /^(token|code|state|password|pass|email|key|secret|signature|sig|auth|session|session_id|id_token|access_token|refresh_token|otp|callbackurl|razorpay_.+|x-amz-.+|x-goog-.+|expires)$/i;

/** Drop sensitive query parameters and fragments from a URL (absolute or relative). Never throws. */
export function sanitizeUrl(value: string): string {
  if (!value || (!value.includes("?") && !value.includes("#"))) return value;
  try {
    const absolute = /^[a-z][a-z0-9+.-]*:/i.test(value);
    const url = new URL(value, "https://placeholder.invalid");
    for (const name of [...url.searchParams.keys()]) {
      if (SENSITIVE_PARAM.test(name)) url.searchParams.set(name, "[redacted]");
    }
    if (/token|code|key/i.test(url.hash)) url.hash = "";
    return absolute ? url.toString() : `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value.split(/[?#]/)[0];
  }
}

const URL_PROPERTY = /(url|referrer|href)$/i;

/** Sanitize every URL-like property (including $set / $set_once) in place. */
export function sanitizeProperties(properties: Record<string, unknown> | undefined): void {
  if (!properties) return;
  for (const [key, value] of Object.entries(properties)) {
    if (typeof value === "string" && URL_PROPERTY.test(key)) properties[key] = sanitizeUrl(value);
    else if ((key === "$set" || key === "$set_once") && value && typeof value === "object") {
      sanitizeProperties(value as Record<string, unknown>);
    }
  }
}

const SECRET_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key|credential|signature|card|cvv|upi/i;

/** Remove secrets from free-form context objects before they leave the server (logs, exceptions). */
export function scrubContext(context: Record<string, unknown> | undefined): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  if (!context) return clean;
  for (const [key, value] of Object.entries(context)) {
    if (value === undefined) continue;
    if (SECRET_KEY.test(key)) clean[key] = "[redacted]";
    else if (typeof value === "string") clean[key] = /^(https?:\/\/|\/)/.test(value) ? sanitizeUrl(value) : value.slice(0, 500);
    else if (typeof value === "number" || typeof value === "boolean" || value === null) clean[key] = value;
    else clean[key] = String(value).slice(0, 200);
  }
  return clean;
}
