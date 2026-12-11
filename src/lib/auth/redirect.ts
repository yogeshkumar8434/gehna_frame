/** Where people land after signing in when no `next` path is given. */
export const DEFAULT_AFTER_SIGN_IN = "/dashboard";

/**
 * Only allow same-site relative paths as post-login destinations, so a crafted
 * `?next=` link can't bounce someone to another site (open redirect).
 */
export function safeNextPath(value: unknown, fallback = DEFAULT_AFTER_SIGN_IN): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}

export function signInPath(next?: string): string {
  return next ? `/sign-in?next=${encodeURIComponent(safeNextPath(next))}` : "/sign-in";
}
