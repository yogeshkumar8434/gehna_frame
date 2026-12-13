import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: bounce visitors without a session cookie to sign-in
 * before rendering. The cookie is NOT trusted — protected pages and the
 * generation API still validate the session against the database.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (getSessionCookie(request)) {
    // Lets the app layout send a new account to onboarding and back to this exact page afterwards.
    const headers = new Headers(request.headers);
    headers.set("x-gf-path", `${pathname}${search}`);
    return NextResponse.next({ request: { headers } });
  }

  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/create/:path*", "/photos/:path*", "/account/:path*", "/billing/:path*", "/admin/:path*", "/invoices/:path*", "/onboarding"],
};
