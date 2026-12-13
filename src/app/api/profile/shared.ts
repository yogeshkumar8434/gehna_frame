import "server-only";
import { NextResponse } from "next/server";
import { site } from "@/content/site";
import { getRequestSession } from "@/lib/auth/session";
import { serverEnv } from "@/lib/env";
import { isSameOrigin } from "@/lib/http/same-origin";

export const NO_STORE = { "Cache-Control": "no-store, private" };

export function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** The signed-in (not blocked) user's id from the session cookie. Never from the request body. */
export async function sessionUserId(request: Request): Promise<{ userId: string; response?: never } | { response: NextResponse; userId?: never }> {
  const session = await getRequestSession(request).catch(() => null);
  if (!session) return { response: json({ error: "Please sign in again.", errorCode: "unauthorized" }, 401) };
  return { userId: session.user.id };
}

/** CSRF guard for writes (see src/lib/http/same-origin.ts). */
export function sameOrigin(request: Request): boolean {
  return isSameOrigin(request, [site.url, serverEnv().BETTER_AUTH_URL]);
}

export const forbidden = () => json({ error: "Forbidden.", errorCode: "forbidden" }, 403);
export const tooMany = () => json({ error: "Too many changes. Please wait a few minutes and try again.", errorCode: "rate_limited" }, 429);
