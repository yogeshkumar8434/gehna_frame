import "server-only";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { adminEmails } from "@/lib/env";

type SessionUser = { id: string; email: string; emailVerified: boolean };

export function isAdminUser(user: SessionUser): boolean {
  return user.emailVerified && adminEmails().has(user.email.toLowerCase());
}

/**
 * The signed-in admin, or a 404 for everyone else (so /admin isn't advertised).
 * Admins are the verified emails listed in ADMIN_EMAILS.
 */
export async function requireAdmin(nextPath = "/admin") {
  const session = await requireSession(nextPath);
  if (!isAdminUser(session.user)) notFound();
  return session.user;
}
