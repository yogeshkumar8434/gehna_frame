import "server-only";
import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth/session";
import { BillingError } from "@/lib/billing/service";
import { InsufficientCreditsError } from "@/lib/billing/credits";
import { logger } from "@/lib/logger";
import { site } from "@/content/site";
import { serverEnv } from "@/lib/env";
import { isSameOrigin } from "@/lib/http/same-origin";

export function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** The signed-in (and not blocked) user, or an error response. */
type ApiUser = { userId: string; email: string; name: string };

export async function apiUser(request: Request): Promise<{ response: NextResponse; user?: never } | { user: ApiUser; response?: never }> {
  const session = await getRequestSession(request).catch(() => null);
  if (!session || session.user.banned) {
    return { response: json({ error: "Please sign in again.", errorCode: "unauthorized" }, 401) };
  }
  return { user: { userId: session.user.id, email: session.user.email, name: session.user.name } };
}

/** Reject cross-site form posts (browsers always send Origin on POST fetches). See src/lib/http/same-origin.ts. */
export function sameOrigin(request: Request): boolean {
  return isSameOrigin(request, [site.url, serverEnv().BETTER_AUTH_URL]);
}

export function errorResponse(error: unknown, context: string) {
  if (error instanceof BillingError) return json({ error: error.message, errorCode: error.code }, error.httpStatus);
  if (error instanceof InsufficientCreditsError) return json({ error: "Not enough credits.", errorCode: "insufficient_credits" }, 402);
  logger.error("billing", context, error);
  return json({ error: "Something went wrong. Please try again.", errorCode: "internal" }, 500);
}
