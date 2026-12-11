import { PostHog } from "posthog-node";
import { APP_VERSION, appEnvironment, POSTHOG_HOST, POSTHOG_TOKEN, posthogConfigured, scrubContext } from "./config";
import { telemetryContext } from "./context";
import type { ServerEvents } from "./events";

/**
 * Server-side PostHog: one long-lived client per Node process (the app runs as
 * a long-lived `next start` container, so events are batched, not sent one by
 * one). Every helper is fire-and-forget and never throws: analytics must not
 * slow down or break a request. Without a token everything is a no-op.
 */

let client: PostHog | null | undefined;

function serverEnabled(): boolean {
  return (
    posthogConfigured() &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    process.env.NODE_ENV !== "test" &&
    // Runtime switch (e.g. CI smoke tests): no server events from this container.
    process.env.POSTHOG_DISABLED !== "true"
  );
}

export function getPostHogServer(): PostHog | null {
  if (client !== undefined) return client;
  if (!serverEnabled()) return (client = null);
  try {
    client = new PostHog(POSTHOG_TOKEN, {
      host: POSTHOG_HOST,
      // Batch: send every 20 events or every 2 s, whichever comes first.
      flushAt: 20,
      flushInterval: 2_000,
      // Never hold a request for long on flag lookups; callers fall back to defaults.
      featureFlagsRequestTimeoutMs: 1_500,
      // Uncaught exceptions / unhandled rejections in the Node process.
      enableExceptionAutocapture: true,
    });
    client.on("error", () => {
      // Network problems talking to PostHog are not application errors; stay quiet.
    });
  } catch {
    client = null;
  }
  return client;
}

/** Properties attached to every server event. */
function baseProperties(): Record<string, unknown> {
  return { app_version: APP_VERSION, app_environment: appEnvironment(), $lib_context: "server" };
}

/** Distinct id for server events with no signed-in user (keeps them off person profiles). */
const ANONYMOUS_SERVER_ID = "gehnaframe-server";

export function captureServerEvent<E extends keyof ServerEvents>(distinctId: string, event: E, properties: ServerEvents[E]): void {
  const ph = getPostHogServer();
  if (!ph) return;
  try {
    ph.capture({ distinctId, event, properties: { ...baseProperties(), ...properties } });
  } catch {
    // ignore
  }
}

const reported = new WeakSet<object>();

export type ExceptionContext = {
  /** Where it happened, e.g. "api/generate", "billing", "s3". */
  component: string;
  distinctId?: string;
  level?: "error" | "warning";
} & Record<string, unknown>;

/**
 * Report an unexpected server error to PostHog error tracking. Each Error
 * object is reported once, even if several layers call this (and
 * `onRequestError` later sees the same error).
 */
export function captureServerException(error: unknown, { component, distinctId, level = "error", ...context }: ExceptionContext): void {
  if (error && typeof error === "object") {
    if (reported.has(error)) return;
    reported.add(error);
  }
  const ph = getPostHogServer();
  if (!ph) return;
  const ctx = telemetryContext();
  const id = distinctId ?? ctx.distinctId;
  try {
    ph.captureException(error instanceof Error ? error : new Error(String(error)), {
      ...(id ? { distinctId: id } : {}),
      level,
      properties: {
        ...baseProperties(),
        component,
        ...(ctx.traceId ? { generation_id: ctx.traceId } : {}),
        ...(id ? {} : { $process_person_profile: false }),
        ...scrubContext(context),
      },
    });
  } catch {
    // ignore
  }
}

export function wasReported(error: unknown): boolean {
  return !!error && typeof error === "object" && reported.has(error);
}

/** Forward a structured log line to PostHog Logs (warn/error only; see src/lib/logger.ts). */
export function captureServerLog(level: "info" | "warn" | "error", body: string, attributes: Record<string, unknown>): void {
  const ph = getPostHogServer();
  if (!ph) return;
  try {
    const ctx = telemetryContext();
    ph.captureLog({
      body: body.slice(0, 2_000),
      level,
      attributes: {
        ...baseProperties(),
        ...(ctx.distinctId ? { user_id: ctx.distinctId } : {}),
        ...(ctx.traceId ? { generation_id: ctx.traceId } : {}),
        ...(ctx.requestId ? { request_id: ctx.requestId } : {}),
        ...scrubContext(attributes),
      } as Record<string, string | number | boolean>,
    });
  } catch {
    // ignore
  }
}

export { ANONYMOUS_SERVER_ID };
