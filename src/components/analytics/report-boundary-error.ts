import { captureClientException } from "@/lib/analytics";

/**
 * Report an error caught by an error boundary. Errors from Server Components
 * carry a `digest` and were already reported on the server (onRequestError),
 * so only browser-side render errors are sent from here.
 */
export function reportBoundaryError(error: unknown, boundary: "segment" | "global"): void {
  const digest = typeof error === "object" && error !== null && "digest" in error ? (error as { digest?: unknown }).digest : undefined;
  if (digest) return;
  captureClientException(error, { boundary, source: "react_error_boundary" });
}
