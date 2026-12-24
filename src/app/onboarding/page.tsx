import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { getPreferredLocale } from "@/i18n/server";
import { safeNextPath, signInPath } from "@/lib/auth/redirect";
import { getSession } from "@/lib/auth/session";
import { logger } from "@/lib/logger";
import { getBusinessProfile, isProfileComplete, type BusinessProfile } from "@/lib/profile/service";
import { getServerFlag } from "@/lib/posthog/flags-server";

export const metadata: Metadata = {
  title: "Set up your shop",
  robots: { index: false, follow: false },
};

/** Where people go after onboarding when no `next` is given. */
const DEFAULT_AFTER_ONBOARDING = "/create";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * /onboarding?next=/path : shop details + optional logo, once per account.
 * Full screen (outside the (app) sidebar). Signed out -> sign-in; already
 * complete -> straight on to `next`.
 */
export default function OnboardingPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Loading />}>
      <Onboarding searchParams={searchParams} />
    </Suspense>
  );
}

async function Onboarding({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).next;
  let next = safeNextPath(Array.isArray(raw) ? raw[0] : raw, DEFAULT_AFTER_ONBOARDING);
  // Never loop back into onboarding.
  if (next === "/onboarding" || next.startsWith("/onboarding?") || next.startsWith("/onboarding/")) next = DEFAULT_AFTER_ONBOARDING;

  const session = await getSession();
  if (!session) {
    redirect(signInPath(next === DEFAULT_AFTER_ONBOARDING ? "/onboarding" : `/onboarding?next=${encodeURIComponent(next)}`));
  }

  // Onboarding switched off in PostHog ("pause-onboarding"): straight to the dashboard (or where they were going).
  if (await getServerFlag("pause-onboarding", session.user.id)) {
    redirect(next === DEFAULT_AFTER_ONBOARDING ? "/dashboard" : next);
  }

  let profile: BusinessProfile | null = null;
  try {
    profile = await getBusinessProfile(session.user.id);
  } catch (error) {
    // Show the form anyway; saving will report any problem.
    logger.error("onboarding", "could not load profile", error);
  }
  if (isProfileComplete(profile)) redirect(next);

  const locale = await getPreferredLocale();
  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="contents">
        <OnboardingFlow profile={profile} next={next} />
      </div>
    </LocaleProvider>
  );
}

/** Static, so it can't know the visitor's language: announced in both. */
function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-ivory" role="status">
      <span aria-hidden className="eyebrow text-ink-muted">GehnaFrame…</span>
      <span className="sr-only">
        Opening your shop setup. <span lang="hi">आपकी दुकान का सेटअप खुल रहा है।</span>
      </span>
    </div>
  );
}
