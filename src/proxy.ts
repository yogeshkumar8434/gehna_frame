import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: bounce visitors without a session cookie to sign-in
 * before rendering. The cookie is NOT trusted — protected pages and the
 * generation API still validate the session against the database.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/create/:path*", "/photos/:path*", "/account/:path*", "/billing/:path*", "/admin/:path*", "/invoices/:path*"],
};
