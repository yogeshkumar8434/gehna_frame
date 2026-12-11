import { randomUUID } from "node:crypto";
import { runWithTelemetry } from "@/lib/posthog/context";
import { finalizeRequest } from "./report";
import { runInScope, type RequestScope } from "./scope";

/**
 * Wrap a route handler with API monitoring:
 *
 *   export const POST = withApiMonitoring(async (request) => { … });
 *
 * - gives the request an ID (Cloudflare's cf-ray, an incoming x-request-id, or
 *   a new UUID), returned in the `x-request-id` response header and attached
 *   to logs, PostHog events and alert emails;
 * - measures the execution time;
 * - reports 4xx answers (as "info", never emailed), 5xx answers and errors
 *   logged with logger.error while answering, and exceptions thrown out of the
 *   handler (re-thrown unchanged, so Next.js behaves exactly as before).
 *
 * The handler's response is returned untouched apart from the header; any
 * monitoring failure is swallowed.
 */
type Handler<A extends unknown[]> = (request: Request, ...args: A) => Response | Promise<Response>;

const REQUEST_ID = /^[A-Za-z0-9._:-]{6,100}$/;

function requestIdFor(request: Request): string {
  const incoming = request.headers.get("x-request-id") ?? request.headers.get("cf-ray");
  return incoming && REQUEST_ID.test(incoming) ? incoming : randomUUID();
}

/** Only our own short machine codes are read from error bodies (never messages or user input). */
async function errorCodeOf(response: Response): Promise<string | null> {
  if (response.status < 400 || !response.headers.get("content-type")?.includes("application/json")) return null;
  try {
    const body = (await response.clone().json()) as { errorCode?: unknown; code?: unknown } | null;
    const code = body?.errorCode ?? body?.code;
    return typeof code === "string" && /^[A-Za-z0-9_]{1,64}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

export function withApiMonitoring<A extends unknown[]>(handler: Handler<A>): (request: Request, ...args: A) => Promise<Response> {
  return async (request, ...args) => {
    let scope: RequestScope;
    try {
      scope = {
        requestId: requestIdFor(request),
        route: new URL(request.url).pathname,
        method: request.method,
        startedAt: Date.now(),
        errors: [],
        finalized: false,
      };
    } catch {
      return handler(request, ...args);
    }

    return runInScope(scope, () =>
      runWithTelemetry({ requestId: scope.requestId }, async () => {
        let response: Response;
        try {
          response = await handler(request, ...args);
        } catch (error) {
          finalizeRequest(scope, { thrown: error });
          throw error;
        }
        try {
          finalizeRequest(scope, { statusCode: response.status, errorCode: await errorCodeOf(response) });
          response.headers.set("x-request-id", scope.requestId);
        } catch {
          // immutable headers or a monitoring bug: the response still goes out
        }
        return response;
      }),
    );
  };
}
