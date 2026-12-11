import type { ClientEventName, ClientEvents } from "@/lib/posthog/events";
import { withPostHog } from "@/lib/posthog/browser";

/**
 * Browser analytics (PostHog). PostHog loads in the background after the page
 * is ready (src/instrumentation-client.ts); calls made before that are queued.
 * Every function here is a no-op when PostHog is off (development, no token,
 * user opted out) and never throws.
 *
 * Never pass personal data (names, emails, phone numbers, image URLs).
 */

export function track<E extends ClientEventName>(event: E, ...[properties]: ClientEvents[E] extends Record<string, never> ? [] : [ClientEvents[E]]): void {
  if (typeof window === "undefined") return;
  withPostHog((ph) => ph.capture(event, properties ?? {}));
}

/** Report a handled error that the user saw (not routine validation). */
export function captureClientException(error: unknown, properties?: Record<string, string | number | boolean>): void {
  if (typeof window === "undefined") return;
  const err = error instanceof Error ? error : new Error(String(error));
  withPostHog((ph) => ph.captureException(err, properties));
}

/** Link this browser to the signed-in user (stable internal id only). */
export function identifyUser(userId: string, properties?: { created_at?: string; email_verified?: boolean }): void {
  if (typeof window === "undefined") return;
  withPostHog((ph) => {
    if (ph.get_distinct_id() === userId) return;
    // A different user was identified in this browser before: start clean, never merge two people.
    if (ph.get_property("$user_state") === "identified") ph.reset();
    ph.identify(userId, properties);
  });
}

/** Forget the user on sign-out: new anonymous id, new session. */
export function resetAnalytics(): void {
  if (typeof window === "undefined") return;
  withPostHog((ph) => ph.reset());
}

/** Reset only if this browser is still linked to a user (session ended elsewhere). */
export function resetIfIdentified(): void {
  if (typeof window === "undefined") return;
  withPostHog((ph) => {
    if (ph.get_property("$user_state") === "identified") ph.reset();
  });
}
