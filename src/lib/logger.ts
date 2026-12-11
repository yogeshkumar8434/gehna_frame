import { noteServerError } from "@/lib/monitoring/report";
import { captureServerException, captureServerLog } from "@/lib/posthog/server";

/**
 * Structured server logging. Writes the same one-line messages to stdout as
 * before (Coolify keeps container logs) and forwards warnings and errors to
 * PostHog Logs, tagged with component, environment, version and the request's
 * user / generation ids. `error()` with an Error also reports it to PostHog
 * error tracking once.
 *
 * Context values are scrubbed (secret-looking keys and URL query strings are
 * redacted). Never pass request bodies, images, prompts or personal data.
 */

type Context = Record<string, unknown>;

function detail(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const logger = {
  info(component: string, message: string, context?: Context): void {
    console.info(`[${component}] ${message}`);
    void context;
  },

  warn(component: string, message: string, context?: Context): void {
    console.warn(`[${component}] ${message}`);
    captureServerLog("warn", message, { component, ...context });
  },

  /**
   * Log an unexpected failure. Pass `expected: true` for handled, routine
   * failures (e.g. a provider returning "busy") so they go to Logs only and
   * not to error tracking or API monitoring (no admin email).
   */
  error(component: string, message: string, error?: unknown, context?: Context & { expected?: boolean }): void {
    const { expected, ...rest } = context ?? {};
    console.error(`[${component}] ${message}${error === undefined ? "" : `: ${detail(error)}`}`);
    captureServerLog("error", error === undefined ? message : `${message}: ${detail(error)}`, { component, ...rest });
    if (error !== undefined && !expected) captureServerException(error, { component, message, ...rest });
    // API monitoring: structured log line, `api_error` event and, if warranted, an admin email.
    if (!expected) noteServerError(component, message, error, rest);
  },
};
