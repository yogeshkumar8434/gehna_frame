"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";
import { identifyUser, resetIfIdentified } from "@/lib/analytics";

/**
 * Keeps PostHog's identity in step with the Better Auth session:
 * identify with the internal user id after sign-in (anonymous browsing before
 * it is linked), and reset when the session is gone so the next person on this
 * browser is never attributed to the previous one. Renders nothing.
 */
export function AnalyticsIdentity() {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id ?? null;
  const createdAt = session?.user.createdAt;
  const verified = session?.user.emailVerified;

  useEffect(() => {
    if (isPending) return;
    if (userId) {
      identifyUser(userId, {
        email_verified: !!verified,
        ...(createdAt ? { created_at: new Date(createdAt).toISOString() } : {}),
      });
    } else {
      // Signed out elsewhere or the session expired.
      resetIfIdentified();
    }
  }, [userId, isPending, createdAt, verified]);

  return null;
}
