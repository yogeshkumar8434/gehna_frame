import { POSTHOG_UI_HOST } from "@/lib/posthog/config";
import { telemetryContext } from "@/lib/posthog/context";
import { ANONYMOUS_SERVER_ID, captureServerEvent } from "@/lib/posthog/server";
import { dispatchAlert, memoryAlertStore, type AlertEmail, type AlertOutcome, type AlertStore } from "./alerts";
import {
  classifySeverity,
  errorNameOf,
  inferService,
  normalizeRoute,
  sanitizeErrorMessage,
  shouldAlert,
  type FailureReport,
} from "./classify";
import { currentScope, insideMonitor, runGuarded, type NotedError, type RequestScope } from "./scope";

/**
 * The one place failures go:
 *   1. a structured JSON line in the container log (Coolify → Logs),
 *   2. an `api_error` event in PostHog,
 *   3. an admin email through Resend, for unexpected failures only
 *      (deduplicated and rate limited, see alerts.ts).
 *
 * Every step is best-effort and isolated: monitoring never throws into the
 * request, never delays the response, and never reports its own failures
 * (they go to the console only), so it can't loop.
 */

export type FailureInput = {
  route: string;
  method: string;
  statusCode: number | null;
  error?: unknown;
  /** Pre-sanitized text used when there's no error object (e.g. a bare 503). */
  message?: string;
  errorCode?: string | null;
  component?: string;
  requestId?: string | null;
  durationMs?: number | null;
  /** Thrown out of the handler (unhandled). */
  thrown?: boolean;
  relatedErrors?: number;
};

export function buildReport(input: FailureInput, now = new Date()): FailureReport {
  const errorName = input.error === undefined ? "HttpError" : errorNameOf(input.error);
  const message = input.error === undefined ? sanitizeErrorMessage(input.message ?? `HTTP ${input.statusCode ?? "?"}`) : sanitizeErrorMessage(input.error);
  const route = normalizeRoute(input.route);
  const component = input.component ?? "api";
  const service = inferService({ route, component, errorName, message });
  const severity = classifySeverity({
    statusCode: input.statusCode,
    thrown: !!input.thrown,
    hasError: input.error !== undefined,
    service,
    errorCode: input.errorCode,
  });
  return {
    route,
    method: input.method.toUpperCase(),
    statusCode: input.statusCode,
    service,
    severity,
    errorName,
    errorCode: input.errorCode ?? null,
    message,
    component,
    requestId: input.requestId ?? null,
    timestamp: now.toISOString(),
    durationMs: input.durationMs ?? null,
    handled: !input.thrown,
    relatedErrors: input.relatedErrors ?? 0,
  };
}

// ---- sinks (replaceable in tests) ------------------------------------------

export type MonitoringSinks = {
  log: (line: string, severity: FailureReport["severity"]) => void;
  capture: (report: FailureReport, alert: AlertOutcome | "skipped") => void;
  alert: (report: FailureReport) => Promise<AlertOutcome>;
};

// One in-process fallback per Node process, shared by every bundle that loads this module.
const g = globalThis as typeof globalThis & { __gehnaframeAlertFallback?: AlertStore };
const fallbackStore: AlertStore = (g.__gehnaframeAlertFallback ??= memoryAlertStore());

/** Alerts go to the admins (ADMIN_EMAILS, comma-separated). None configured = no alert emails. */
function alertRecipients(): string[] {
  // Never email from tests or while `next build` prerenders pages.
  if (process.env.NODE_ENV === "test" || process.env.NEXT_PHASE === "phase-production-build") return [];
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  return [...new Set(emails)].slice(0, 10);
}

async function productionAlert(report: FailureReport): Promise<AlertOutcome> {
  const recipients = alertRecipients();
  if (recipients.length === 0) return "disabled";
  let store: AlertStore = fallbackStore;
  try {
    store = (await import("./alert-store-mongo")).mongoAlertStore;
  } catch {
    // MongoDB module unavailable: keep the in-process limits.
  }
  return dispatchAlert(report, {
    recipients,
    store,
    fallbackStore,
    posthogUrl: `${POSTHOG_UI_HOST}/error_tracking`,
    send: async (email: AlertEmail) => {
      const { sendEmail } = await import("@/lib/auth/email");
      await sendEmail(email);
    },
  });
}

const defaultSinks: MonitoringSinks = {
  log(line, severity) {
    if (severity === "info") console.info(line);
    else if (severity === "warning") console.warn(line);
    else console.error(line);
  },
  capture(report, alert) {
    const { distinctId } = telemetryContext();
    captureServerEvent(distinctId ?? ANONYMOUS_SERVER_ID, "api_error", {
      route: report.route,
      method: report.method,
      status_code: report.statusCode,
      service: report.service,
      severity: report.severity,
      error_name: report.errorName,
      error_code: report.errorCode,
      error_message: report.message,
      component: report.component,
      request_id: report.requestId,
      duration_ms: report.durationMs,
      handled: report.handled,
      related_errors: report.relatedErrors,
      occurred_at: report.timestamp,
      alert,
      ...(distinctId ? {} : { $process_person_profile: false }),
    });
  },
  alert: productionAlert,
};

let sinks: MonitoringSinks = defaultSinks;

/** Tests only: swap the outputs. Returns a function that restores the defaults. */
export function setMonitoringSinksForTests(next: Partial<MonitoringSinks>): () => void {
  sinks = { ...defaultSinks, ...next };
  return () => {
    sinks = defaultSinks;
  };
}

/** Report one failure. Synchronous for the caller; the email is sent in the background. */
export function reportFailure(input: FailureInput): FailureReport | null {
  if (insideMonitor()) return null;
  try {
    return runGuarded(() => {
      const report = buildReport(input);
      const alertable = shouldAlert(report.severity);
      sinks.log(JSON.stringify({ level: report.severity, type: "api_error", ...report, alertable }), report.severity);
      if (!alertable) {
        sinks.capture(report, "skipped");
        return report;
      }
      void sinks
        .alert(report)
        .catch((): AlertOutcome => "failed")
        .then((outcome) => {
          sinks.capture(report, outcome);
          if (outcome === "failed") console.error(JSON.stringify({ level: "warning", type: "alert_failed", requestId: report.requestId, service: report.service }));
        })
        .catch(() => undefined);
      return report;
    });
  } catch {
    return null;
  }
}

// ---- hooks used by the logger, the route wrapper and onRequestError ---------

// Next.js bundles instrumentation.ts separately from route handlers, so module
// state isn't shared between them: the "already reported" mark lives on the
// error object itself (a non-enumerable, process-wide symbol).
const MONITORED = Symbol.for("gehnaframe.monitoring.reported");

export function markMonitored(error: unknown): void {
  if (!error || typeof error !== "object") return;
  try {
    Object.defineProperty(error, MONITORED, { value: true, enumerable: false, configurable: true });
  } catch {
    // frozen object: at worst it is reported twice
  }
}

export function wasMonitored(error: unknown): boolean {
  return !!error && typeof error === "object" && (error as Record<symbol, unknown>)[MONITORED] === true;
}

/**
 * Called by logger.error for unexpected failures. Inside a running API
 * request the error is held and reported once with the final status code;
 * otherwise (streams, after(), server actions, jobs) it is reported now.
 */
export function noteServerError(component: string, message: string, error: unknown, context: Record<string, unknown> = {}): void {
  if (insideMonitor()) return;
  try {
    const scope = currentScope();
    if (scope && !scope.finalized) {
      scope.errors.push({ component, message, error, context });
      return;
    }
    const status = typeof context.http_status === "number" ? context.http_status : null;
    reportFailure({
      route: scope?.route ?? `(${component})`,
      method: scope?.method ?? "-",
      statusCode: status,
      error: error ?? new Error(message),
      errorCode: typeof context.error_code === "string" ? context.error_code : null,
      component,
      requestId: scope?.requestId ?? telemetryContext().requestId ?? null,
      durationMs: scope ? Date.now() - scope.startedAt : null,
    });
    markMonitored(error);
  } catch {
    // never affects the caller
  }
}

/** End of a monitored request: one report for its outcome, if anything went wrong. */
export function finalizeRequest(scope: RequestScope, outcome: { statusCode: number; errorCode?: string | null } | { thrown: unknown }): void {
  scope.finalized = true;
  try {
    const durationMs = Date.now() - scope.startedAt;
    const base = { route: scope.route, method: scope.method, requestId: scope.requestId, durationMs };
    const [first, ...rest] = scope.errors as [NotedError | undefined, ...NotedError[]];
    if ("thrown" in outcome) {
      reportFailure({ ...base, statusCode: 500, error: outcome.thrown, component: "api", thrown: true, relatedErrors: scope.errors.length });
      markMonitored(outcome.thrown);
      return;
    }
    if (outcome.statusCode < 400 && !first) return;
    reportFailure({
      ...base,
      statusCode: outcome.statusCode,
      errorCode: outcome.errorCode ?? null,
      error: first ? (first.error ?? new Error(first.message)) : undefined,
      message: first ? undefined : `HTTP ${outcome.statusCode}${outcome.errorCode ? ` ${outcome.errorCode}` : ""}`,
      component: first?.component ?? "api",
      relatedErrors: rest.length,
    });
    if (first) markMonitored(first.error);
  } catch {
    // never affects the response
  }
}
