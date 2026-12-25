/**
 * Feature flags (remote toggles) — the single list of flags the app reads.
 *
 * Create a flag with the same key in PostHog → Feature flags to control it
 * without a redeploy. Until a flag exists (or when PostHog is unreachable) the
 * `default` is used, so a missing flag never changes behaviour.
 *
 * Kill switches are evaluated on the SERVER and enforced there. Client-side
 * flags only change what is shown; they are never a security boundary.
 */
export const FEATURE_FLAGS = {
  /** Emergency stop for new photo generation (e.g. Gemini outage or cost spike). Server-enforced. */
  "pause-generation": { kind: "boolean", default: false },
  /** Emergency stop for new payments / checkouts (e.g. Razorpay incident). Server-enforced. */
  "pause-checkout": { kind: "boolean", default: false },

  // ---- Sign-in and sign-up (server-enforced; the buttons/forms are hidden too).
  // Safety: if both sign-in methods end up off, email sign-in stays on so that
  // nobody (including admins) is locked out. See src/lib/auth/availability.ts.
  /** Hide "Continue with Google" and refuse Google sign-in (e.g. Google OAuth incident). */
  "pause-google-sign-in": { kind: "boolean", default: false },
  /** Hide the email + password form and refuse email sign-in and email sign-up. */
  "pause-email-sign-in": { kind: "boolean", default: false },
  /** Stop new accounts (email and Google); existing customers can still sign in. */
  "pause-sign-ups": { kind: "boolean", default: false },

  /**
   * Skip the "Set up your shop" onboarding after sign-in: new accounts go
   * straight to the dashboard and /onboarding redirects there. Shop details can
   * still be filled in later from the Account page.
   */
  "pause-onboarding": { kind: "boolean", default: false },
  /**
   * Stop selling the ₹1 trial pack (e.g. abuse). Server-enforced at checkout and
   * hidden on /billing and the dashboard. The public pages are prerendered and
   * still mention it: to remove it there too, release with BILLING_TRIAL_CREDITS=0.
   */
  "pause-trial-pack": { kind: "boolean", default: false },

  /** Stop the contact and "request a call" forms (e.g. spam wave); the email address stays visible. */
  "pause-enquiries": { kind: "boolean", default: false },
  /**
   * Site-wide notice bar (maintenance, outage, offer). Turn the flag on and set
   * its JSON payload to {"message": "...", "tone": "info" | "warning"}.
   */
  "site-announcement": { kind: "boolean", default: false },
  /**
   * Prepared A/B test for the homepage hero call to action. Not wired into the
   * UI until an experiment is approved; reading it is safe ("control").
   */
  "exp-hero-cta": { kind: "multivariate", variants: ["control", "test"], default: "control" },
} as const;

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

export type FlagValue<K extends FeatureFlagKey> = (typeof FEATURE_FLAGS)[K] extends { kind: "multivariate"; variants: readonly (infer V)[] }
  ? V
  : boolean;

/** Turn whatever PostHog returned into a known value, falling back to the default. */
export function coerceFlag<K extends FeatureFlagKey>(key: K, raw: unknown): FlagValue<K> {
  const def = FEATURE_FLAGS[key];
  if (def.kind === "boolean") {
    return (typeof raw === "boolean" ? raw : typeof raw === "string" ? raw !== "false" && raw !== "control" : def.default) as FlagValue<K>;
  }
  return ((def.variants as readonly unknown[]).includes(raw) ? raw : def.default) as FlagValue<K>;
}
