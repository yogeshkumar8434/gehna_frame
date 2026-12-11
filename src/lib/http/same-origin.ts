/**
 * CSRF guard for state-changing API calls: the browser's Origin header must be
 * this site. Behind Coolify's proxy the server's own URL is the container's
 * (http://0.0.0.0:3000), never the public one, so the public address comes
 * from configuration (NEXT_PUBLIC_SITE_URL / BETTER_AUTH_URL) and from the
 * Host / X-Forwarded-Host headers the browser and proxy set. A cross-site page
 * can't forge any of these on a victim's request.
 *
 * Requests without Origin (same-origin GETs, server-to-server) are allowed;
 * they still need a valid session.
 */
function originOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const { origin } = new URL(value);
    return origin === "null" ? null : origin;
  } catch {
    return null;
  }
}

function first(value: string | null): string | null {
  const item = value?.split(",")[0]?.trim();
  return item || null;
}

export function allowedOrigins(request: Request, configured: (string | null | undefined)[]): Set<string> {
  const allowed = new Set<string>();
  for (const value of [request.url, ...configured]) {
    const origin = originOf(value);
    if (origin) allowed.add(origin);
  }
  const host = first(request.headers.get("x-forwarded-host")) ?? first(request.headers.get("host"));
  if (host && /^[a-z0-9.-]+(:\d+)?$/i.test(host)) {
    const proto = first(request.headers.get("x-forwarded-proto"));
    allowed.add(`${proto === "http" ? "http" : "https"}://${host.toLowerCase()}`);
  }
  return allowed;
}

export function isSameOrigin(request: Request, configured: (string | null | undefined)[]): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const normalized = originOf(origin);
  return !!normalized && allowedOrigins(request, configured).has(normalized);
}
