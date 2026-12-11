import type { Instrumentation } from "next";

/**
 * Server error tracking: Next.js calls onRequestError for errors thrown while
 * rendering pages, in Server Actions and in route handlers. They are sent to
 * PostHog error tracking with the route context (never headers or cookies).
 * Errors that our own code already reported are skipped.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Start the client early so uncaught exceptions / unhandled rejections are captured.
    const { getPostHogServer } = await import("@/lib/posthog/server");
    getPostHogServer();
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { captureServerException } = await import("@/lib/posthog/server");
    const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : undefined;
    // API monitoring (log line, `api_error` event, admin email). Errors already
    // reported by withApiMonitoring or logger.error are skipped.
    const { reportFailure, wasMonitored, markMonitored } = await import("@/lib/monitoring/report");
    if (!wasMonitored(error)) {
      markMonitored(error);
      reportFailure({
        route: request.path,
        method: request.method,
        statusCode: 500,
        error,
        component: `next/${context.routeType}`,
        thrown: true,
      });
    }
    captureServerException(error, {
      component: "next",
      path: request.path,
      method: request.method,
      router_kind: context.routerKind,
      route_path: context.routePath,
      route_type: context.routeType,
      render_source: "renderSource" in context ? String(context.renderSource) : undefined,
      digest,
    });
  } catch {
    // Reporting must never affect the response.
  }
};
