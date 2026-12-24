import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/AppShell";
import { requireSession } from "@/lib/auth/session";
import { findPlan, loadBillingConfig } from "@/lib/billing/config";
import { getBalance } from "@/lib/billing/credits";
import { isPremiumStatus } from "@/lib/billing/premium";
import { currentSubscription } from "@/lib/billing/service";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { getPreferredLocale } from "@/i18n/server";
import { getBusinessProfile, isProfileComplete } from "@/lib/profile/service";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { grantSignupCreditsQuietly } from "@/lib/billing/signup-credits";

/**
 * Signed-in area: dashboard, studio, photos, credits and account share one frame.
 * These pages have one URL in both languages: they render in the visitor's
 * saved language (gf_lang cookie), and the language switch re-renders them in
 * place with router.refresh().
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellLoading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

/** Server-side session check (the proxy's cookie check is only optimistic). */
async function Shell({ children }: { children: ReactNode }) {
  const { user } = await requireSession("/dashboard");
  // Safety net for the free sign-up credits (normally granted by the auth hooks when
  // the email is verified). Idempotent and once per email; never blocks the page.
  // Runs before the onboarding redirect so it also covers accounts still setting up.
  await grantSignupCreditsQuietly(user);
  // New accounts (email or Google) set up their shop first, unless onboarding is
  // switched off in PostHog ("pause-onboarding"). A database hiccup (undefined) never locks anyone out.
  const [onboardingPaused, profile] = await Promise.all([
    getServerFlag("pause-onboarding", user.id),
    getBusinessProfile(user.id).catch(() => undefined),
  ]);
  if (!onboardingPaused && profile !== undefined && !isProfileComplete(profile)) {
    const path = (await headers()).get("x-gf-path");
    redirect(path?.startsWith("/") && !path.startsWith("//") ? `/onboarding?next=${encodeURIComponent(path)}` : "/onboarding");
  }
  const locale = await getPreferredLocale();
  // Credits and plan only decorate the frame; never block the page on them.
  const [balance, subscription] = await Promise.all([
    getBalance(user.id).catch(() => null),
    currentSubscription(user.id).catch(() => null),
  ]);
  const premium = isPremiumStatus(subscription?.status);
  const planName = subscription ? (findPlan(loadBillingConfig(), subscription.planId)?.name ?? null) : null;

  // Client Components read the language with useLocale(); `lang` selects the Hindi font and typography rules.
  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="contents">
        <AppShell user={{ name: user.name, email: user.email, image: user.image ?? null }} balance={balance} premium={premium} planName={planName} locale={locale}>
          {children}
        </AppShell>
      </div>
    </LocaleProvider>
  );
}

/** Static, so it can't know the visitor's language: the brand name, announced in both. */
function ShellLoading() {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-ivory" role="status">
      <span aria-hidden className="eyebrow text-ink-muted">GehnaFrame…</span>
      <span className="sr-only">
        Opening your studio. <span lang="hi">स्टूडियो खुल रहा है।</span>
      </span>
    </div>
  );
}
