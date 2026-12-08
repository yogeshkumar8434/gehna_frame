import "server-only";
import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth/session";
import { BillingError } from "@/lib/billing/service";
import { InsufficientCreditsError } from "@/lib/billing/credits";

export function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** The signed-in (and not blocked) user, or an error response. */
export async function apiUser(request: Request) {
  const session = await getRequestSession(request).catch(() => null);
  if (!session || session.user.banned) {
    return { response: json({ error: "Please sign in again.", errorCode: "unauthorized" }, 401) } as const;
  }
  return { user: { userId: session.user.id, email: session.user.email, name: session.user.name } } as const;
}

/** Reject cross-site form posts (browsers always send Origin on POST fetches). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

export function errorResponse(error: unknown, context: string) {
  if (error instanceof BillingError) return json({ error: error.message, errorCode: error.code }, error.httpStatus);
  if (error instanceof InsufficientCreditsError) return json({ error: "Not enough credits.", errorCode: "insufficient_credits" }, 402);
  console.error(`[billing] ${context}:`, error instanceof Error ? error.message : error);
  return json({ error: "Something went wrong. Please try again.", errorCode: "internal" }, 500);
}
