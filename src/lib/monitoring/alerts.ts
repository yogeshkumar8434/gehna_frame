import { fingerprint, type FailureReport } from "./classify";

/**
 * Admin email alerts with deduplication and rate limiting.
 *
 * - The same failure (same fingerprint) is emailed at most once per
 *   DEDUPE_WINDOW_MS; repeats in between are counted and reported in the next
 *   email for that failure.
 * - At most MAX_ALERTS_PER_HOUR emails go out per hour in total, so an outage
 *   that produces many different errors still can't flood the inbox.
 *
 * State lives in MongoDB (shared by all containers, survives restarts). If
 * MongoDB itself is down, which is exactly when an alert matters, an
 * in-process store takes over with the same limits.
 */

export const DEDUPE_WINDOW_MS = 30 * 60_000;
export const MAX_ALERTS_PER_HOUR = 10;

export type ClaimResult = { send: boolean; suppressed: number };

export interface AlertStore {
  /** May this fingerprint be emailed now? Also returns how many repeats were held back since the last email. */
  claim(fingerprint: string, now: Date, windowMs: number): Promise<ClaimResult>;
  /** Count one email against the hourly budget; false when the budget is spent. */
  takeHourlySlot(now: Date, maxPerHour: number): Promise<boolean>;
}

export type AlertEmail = { to: string[]; subject: string; text: string; html: string };

export type AlertDeps = {
  /** Admin inboxes (ADMIN_EMAILS). Empty = alerts off. */
  recipients: string[];
  store: AlertStore;
  /** Used when `store` fails. */
  fallbackStore: AlertStore;
  send: (email: AlertEmail) => Promise<void>;
  now?: () => Date;
  /** Link target for "open in PostHog". */
  posthogUrl?: string;
};

export type AlertOutcome = "sent" | "deduplicated" | "rate_limited" | "disabled" | "failed";

/** In-process store: used in tests and as the fallback when MongoDB is unavailable. */
export function memoryAlertStore(): AlertStore {
  const seen = new Map<string, { lastSentAt: number; suppressed: number }>();
  const hours = new Map<string, number>();
  return {
    async claim(fp, now, windowMs) {
      const entry = seen.get(fp);
      if (entry && now.getTime() - entry.lastSentAt < windowMs) {
        entry.suppressed += 1;
        return { send: false, suppressed: entry.suppressed };
      }
      const suppressed = entry?.suppressed ?? 0;
      seen.set(fp, { lastSentAt: now.getTime(), suppressed: 0 });
      if (seen.size > 2_000) seen.delete(seen.keys().next().value as string);
      return { send: true, suppressed };
    },
    async takeHourlySlot(now, max) {
      const key = hourKey(now);
      const count = (hours.get(key) ?? 0) + 1;
      hours.clear();
      hours.set(key, count);
      return count <= max;
    },
  };
}

export function hourKey(now: Date): string {
  return now.toISOString().slice(0, 13); // "2026-12-12T09"
}

async function withFallback<T>(primary: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  try {
    return await primary();
  } catch {
    return fallback();
  }
}

/** Decide, then send. Never throws: the result says what happened. */
export async function dispatchAlert(report: FailureReport, deps: AlertDeps): Promise<AlertOutcome> {
  if (deps.recipients.length === 0) return "disabled";
  const now = deps.now?.() ?? new Date();
  const fp = fingerprint(report);
  try {
    const claim = await withFallback(
      () => deps.store.claim(fp, now, DEDUPE_WINDOW_MS),
      () => deps.fallbackStore.claim(fp, now, DEDUPE_WINDOW_MS),
    );
    if (!claim.send) return "deduplicated";
    const slot = await withFallback(
      () => deps.store.takeHourlySlot(now, MAX_ALERTS_PER_HOUR),
      () => deps.fallbackStore.takeHourlySlot(now, MAX_ALERTS_PER_HOUR),
    );
    if (!slot) return "rate_limited";
    await deps.send(composeAlertEmail(report, { to: deps.recipients, fingerprint: fp, suppressed: claim.suppressed, posthogUrl: deps.posthogUrl }));
    return "sent";
  } catch {
    return "failed";
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Plain, scannable email. Contains only the sanitized report: no user data, request bodies or secrets. */
export function composeAlertEmail(
  report: FailureReport,
  options: { to: string[]; fingerprint: string; suppressed: number; posthogUrl?: string },
): AlertEmail {
  const status = report.statusCode ?? "n/a";
  const subject = `[GehnaFrame ${report.severity.toUpperCase()}] ${report.service}: ${report.method} ${report.route} → ${status}`;
  const rows: [string, string][] = [
    ["Severity", report.severity],
    ["Service", report.service],
    ["Route", `${report.method} ${report.route}`],
    ["Status", String(status)],
    ["Error", `${report.errorName}${report.errorCode ? ` (${report.errorCode})` : ""}`],
    ["Message", report.message],
    ["Handled", report.handled ? "yes (the user got an error response)" : "no (thrown out of the handler)"],
    ["Request ID", report.requestId ?? "n/a"],
    ["Time (UTC)", report.timestamp],
    ["Duration", report.durationMs === null ? "n/a" : `${report.durationMs} ms`],
    ["Logged by", report.component],
    ["Fingerprint", options.fingerprint],
  ];
  if (report.relatedErrors > 0) rows.push(["Related errors", `${report.relatedErrors} more in the same request`]);
  if (options.suppressed > 0) rows.push(["Repeats", `${options.suppressed} identical failure(s) since the last alert were not emailed`]);

  const hint = `Find the full log line in Coolify (application → Logs) by searching for the request ID.${options.posthogUrl ? ` PostHog: ${options.posthogUrl}` : ""}`;
  const footer = `Identical failures are emailed at most once every ${DEDUPE_WINDOW_MS / 60_000} minutes, and at most ${MAX_ALERTS_PER_HOUR} alerts are sent per hour.`;
  const text = [subject, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", hint, footer].join("\n");
  const html = `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#171613">
<h2 style="font-size:18px;margin:0 0 12px">${escapeHtml(subject)}</h2>
<table cellpadding="6" style="border-collapse:collapse;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="color:#5f5850;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
    .join("")}</table>
<p style="font-size:13px;color:#5f5850">${escapeHtml(hint)}<br>${escapeHtml(footer)}</p>
</body></html>`;
  return { to: options.to, subject: subject.slice(0, 200), text, html };
}
