import { createHash } from "node:crypto";

/**
 * Pure rules for API failure monitoring: which service failed, how severe it
 * is, whether it deserves an admin email, and how to describe it without
 * leaking personal data or secrets. No I/O here (see report.ts), so every rule
 * is unit-tested in monitoring.test.ts.
 */

export type Severity = "info" | "warning" | "error" | "critical";
export type Service = "auth" | "email" | "image_generation" | "gemini" | "s3" | "razorpay" | "mongodb" | "app";

/** One failure, as sent to PostHog, the runtime log and (when alertable) the admin email. */
export type FailureReport = {
  route: string;
  method: string;
  statusCode: number | null;
  service: Service;
  severity: Severity;
  /** Error class name, e.g. "MongoServerError", "StorageError"; "HttpError" for a bare status. */
  errorName: string;
  /** Our own client-facing error code (e.g. "storage_unavailable"), when the response had one. */
  errorCode: string | null;
  /** Sanitized: no emails, URLs, ids, tokens, connection strings or long numbers. */
  message: string;
  /** Where it was logged (logger component), e.g. "api/generate", "billing", "next". */
  component: string;
  requestId: string | null;
  timestamp: string;
  durationMs: number | null;
  /** false = thrown out of the handler (unhandled); true = caught and answered by our code. */
  handled: boolean;
  /** Further errors logged during the same request (only the first is described). */
  relatedErrors: number;
};

/**
 * Error codes that describe a normal outcome, not a fault: user mistakes,
 * missing sign-in, intentional cancellations, kill switches and payment
 * cancellations. Never emailed, whatever their HTTP status.
 */
export const EXPECTED_ERROR_CODES: ReadonlySet<string> = new Set([
  // request validation / user input
  "invalid_request",
  "invalid_upload",
  "invalid_style",
  "unsupported_file_type",
  "file_too_large",
  "not_jewellery",
  "unclear_product",
  "VALIDATION_ERROR",
  // sign-in (wrong password, unknown user, unverified email, rate limits)
  "unauthorized",
  "INVALID_EMAIL_OR_PASSWORD",
  "INVALID_PASSWORD",
  "USER_NOT_FOUND",
  "EMAIL_NOT_VERIFIED",
  "USER_ALREADY_EXISTS",
  "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
  "PASSWORD_TOO_SHORT",
  "PASSWORD_TOO_LONG",
  "INVALID_TOKEN",
  "TOO_MANY_REQUESTS",
  // intentional cancellations and kill switches
  "client_disconnected",
  "payment_cancelled",
  "generation_paused",
  "checkout_paused",
  "GOOGLE_SIGN_IN_PAUSED",
  "EMAIL_SIGN_IN_PAUSED",
  "SIGN_UPS_PAUSED",
  // billing outcomes that are the customer's, not ours
  "insufficient_credits",
  "already_subscribed",
  "no_longer_offered",
  "payment_incomplete",
  "invalid_signature",
  "not_found",
  "rate_limited",
  "too_many_active",
]);

/**
 * 4xx codes that real customers should never get. A burst usually means a
 * deployment or proxy problem (e.g. the same-origin check rejecting our own
 * site), so they are emailed like a server error. Deduplication keeps a
 * hostile scanner from flooding the inbox.
 */
export const ALERTABLE_CLIENT_CODES: ReadonlySet<string> = new Set(["forbidden", "not_configured"]);

/** Services whose failure stops money or sign-ins: always "critical". */
const CRITICAL_SERVICES: ReadonlySet<Service> = new Set(["mongodb", "razorpay", "email"]);

export function isExpectedCode(code: string | null | undefined): boolean {
  return !!code && EXPECTED_ERROR_CODES.has(code);
}

/** Which external service (or area) a failure belongs to: the error first, then where it was logged, then the route. */
export function inferService(input: { route: string; component?: string; errorName?: string; message?: string }): Service {
  const name = input.errorName ?? "";
  const component = (input.component ?? "").toLowerCase();
  const message = input.message ?? "";
  if (/^Mongo|MongoError|MongoServer|MongoNetwork|MongoTopology/.test(name) || component === "db") return "mongodb";
  if (name === "StorageError" || /^S3|NoSuchKey|NoSuchBucket/.test(name) || component.includes("s3") || component.includes("storage")) return "s3";
  if (component.includes("email") || /email provider/i.test(message)) return "email";
  if (component.includes("gemini") || component === "agent") return "gemini";
  if (component.includes("billing") || component.includes("razorpay")) return "razorpay";
  const route = input.route;
  if (route.startsWith("/api/auth")) return "auth";
  if (route.startsWith("/api/billing")) return "razorpay";
  if (route.startsWith("/api/generations")) return "s3";
  if (route.startsWith("/api/generate")) return "image_generation";
  if (component.includes("auth")) return "auth";
  return "app";
}

/**
 * - expected codes and plain 4xx answers → "info" (logged, never emailed)
 * - thrown out of a handler → "critical"
 * - 5xx, or an unexpected error logged while answering → "error",
 *   or "critical" for MongoDB, Razorpay and email delivery
 */
export function classifySeverity(input: { statusCode: number | null; thrown: boolean; hasError: boolean; service: Service; errorCode?: string | null }): Severity {
  if (isExpectedCode(input.errorCode)) return "info";
  if (input.errorCode && ALERTABLE_CLIENT_CODES.has(input.errorCode)) return "error";
  if (input.thrown) return "critical";
  const serverFailure = input.statusCode === null || input.statusCode >= 500;
  if (!input.hasError && !serverFailure) return "info";
  return CRITICAL_SERVICES.has(input.service) ? "critical" : "error";
}

export function shouldAlert(severity: Severity): boolean {
  return severity === "error" || severity === "critical";
}

/**
 * Strip anything personal or secret from an error message. Error texts from
 * drivers and SDKs can contain connection strings, URLs with signatures,
 * emails, payment ids or storage keys.
 */
export function sanitizeErrorMessage(value: unknown): string {
  let text = value instanceof Error ? value.message : typeof value === "string" ? value : String(value ?? "");
  text = text
    .replace(/mongodb(\+srv)?:\/\/\S+/gi, "[connection-string]")
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]+/gi, "[url]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(bearer|basic)\s+[^\s,;]+/gi, "$1 [redacted]")
    .replace(/\b(password|passwd|pass|secret|token|api[-_]?key|key|signature|sig|authorization|cookie|otp|cvv|card)(["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;&]+)/gi, "$1$2[redacted]")
    .replace(/\b(pay|order|sub|plan|cust|rfnd|inv)_[A-Za-z0-9]{6,}\b/g, "[razorpay-id]")
    .replace(/\b(originals|generated)\/[^\s"']+/g, "[storage-key]")
    .replace(/\b[0-9a-f]{24}\b/gi, "[id]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[redacted]")
    .replace(/\+?\d[\d -]{8,}\d/g, "[number]")
    .replace(/\s+/g, " ")
    .trim();
  return (text || "(no message)").slice(0, 300);
}

/** Collapse ids in a path so one route has one name: /api/generations/[id]/image. */
export function normalizeRoute(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] || "/";
  return path
    .split("/")
    .map((part) => (/^[0-9a-f]{24}$/i.test(part) || /^[0-9a-f-]{36}$/i.test(part) || /^\d+$/.test(part) ? "[id]" : part))
    .join("/")
    .slice(0, 200);
}

/** Same failure → same fingerprint, so repeats are deduplicated (alerts) and grouped (PostHog). */
export function fingerprint(report: Pick<FailureReport, "service" | "method" | "route" | "statusCode" | "errorName" | "errorCode" | "message">): string {
  const what = report.errorCode ?? report.message.replace(/\d+/g, "#").slice(0, 120);
  const key = [report.service, report.method, report.route, report.statusCode ?? "-", report.errorName, what].join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}

/** The class name of an error without trusting its message. */
export function errorNameOf(error: unknown): string {
  if (error instanceof Error) return (error.name && error.name !== "Error" ? error.name : error.constructor?.name) || "Error";
  return error === undefined ? "HttpError" : typeof error;
}
