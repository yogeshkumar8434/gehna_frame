import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { signInPath } from "./redirect";

/** Blocked users are treated as signed out everywhere (their sessions are also revoked on block). */
function activeOnly<T extends { user: { banned?: boolean | null } } | null>(session: T): T | null {
  return session && !session.user.banned ? session : null;
}

/** The current session, validated against the database. `null` when signed out or blocked. */
export async function getSession() {
  return activeOnly(await auth.api.getSession({ headers: await headers() }));
}

/** Validate the session for a Route Handler request. `null` when signed out or blocked. */
export async function getRequestSession(request: Request) {
  return activeOnly(await auth.api.getSession({ headers: request.headers }));
}

/** Redirect to sign-in unless there is a valid session. */
export async function requireSession(nextPath: string) {
  const session = await getSession();
  if (!session) redirect(signInPath(nextPath));
  return session;
}
