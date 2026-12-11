import "server-only";
import { isGoogleAuthConfigured } from "@/lib/env";
import { getServerFlag } from "@/lib/posthog/flags-server";

export type AuthAvailability = {
  /** "Continue with Google" is configured and not paused. */
  google: boolean;
  /** Email + password sign-in / sign-up is not paused. */
  email: boolean;
  /** New accounts may be created. */
  signUps: boolean;
};

/**
 * Which sign-in methods are open right now (PostHog kill switches + config).
 * Used both to render the auth pages and to enforce the same rules in Better
 * Auth, so a hidden button can't be bypassed by calling the API directly.
 *
 * Never locks everyone out: if Google is off (paused or not configured) and
 * email is paused too, email sign-in stays available so admins can still get in.
 * Flags fail open, so a PostHog outage never blocks sign-in.
 */
export async function authAvailability(): Promise<AuthAvailability> {
  const [googlePaused, emailPaused, signUpsPaused] = await Promise.all([
    getServerFlag("pause-google-sign-in"),
    getServerFlag("pause-email-sign-in"),
    getServerFlag("pause-sign-ups"),
  ]);
  const google = isGoogleAuthConfigured() && !googlePaused;
  const email = !emailPaused || !google;
  return { google, email, signUps: !signUpsPaused };
}
