import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { signInPath } from "./redirect";

/** The current session, validated against the database. `null` when signed out. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Validate the session for a Route Handler request. */
export async function getRequestSession(request: Request) {
  return auth.api.getSession({ headers: request.headers });
}

/** Redirect to sign-in unless there is a valid session. */
export async function requireSession(nextPath: string) {
  const session = await getSession();
  if (!session) redirect(signInPath(nextPath));
  return session;
}
