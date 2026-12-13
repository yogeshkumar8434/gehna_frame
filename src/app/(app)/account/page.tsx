import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountActions } from "@/components/auth/AccountActions";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { PremiumBadge } from "@/components/landing/AccountChip";
import { CtaLink } from "@/components/landing/primitives";
import type { Locale } from "@/i18n/config";
import { appText, jewelleryLabel } from "@/i18n/messages/app";
import { getPreferredLocale } from "@/i18n/server";
import { isPremiumStatus } from "@/lib/billing/premium";
import { requireSession } from "@/lib/auth/session";
import { BusinessProfileForm } from "@/components/onboarding/BusinessProfileForm";
import { getBusinessProfile } from "@/lib/profile/service";
import { getBillingSummary } from "@/lib/billing/service";
import { listRecentGenerations, type GenerationSummary } from "@/lib/db/generations";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
      <div className="mx-auto w-full max-w-3xl">
        <Suspense fallback={<FormSkeleton rows={2} />}>
          <AccountContent />
        </Suspense>
      </div>
    </main>
  );
}

/** Reads the saved language (a cookie), so the heading renders per request too. */
async function AccountContent() {
  const locale = await getPreferredLocale();
  const t = appText[locale].account;
  return (
    <>
      <p className="eyebrow text-champagne-deep">{t.eyebrow}</p>
      <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">{t.title}</h1>
      <div className="mt-9 border border-obsidian/10 bg-white p-6 sm:p-8">
        <Suspense fallback={<FormSkeleton rows={2} />}>
          <AccountDetails locale={locale} />
        </Suspense>
      </div>
    </>
  );
}

// hi-IN keeps Latin digits ("13 दिस॰ 2026, 4:00 pm").
const dateFormat: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }),
  hi: new Intl.DateTimeFormat("hi-IN", { dateStyle: "medium", timeStyle: "short" }),
};

/** Reads the session at request time, so it streams in behind the Suspense boundary. */
async function AccountDetails({ locale }: { locale: Locale }) {
  const t = appText[locale].account;
  const tp = appText[locale].photo;
  const { user } = await requireSession("/account");
  const [recent, billing, shop] = await Promise.all([
    listRecentGenerations(user.id).catch((error: unknown) => {
      logger.error("account", "could not load generations", error);
      return null;
    }),
    getBillingSummary(user.id).catch((error: unknown) => {
      logger.error("account", "could not load billing", error);
      return null;
    }),
    getBusinessProfile(user.id).catch((error: unknown) => {
      logger.error("account", "could not load shop profile", error);
      return undefined;
    }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <dl className="grid gap-5 sm:grid-cols-2" data-private>
        <div>
          <dt className="eyebrow text-ink-muted">{t.name}</dt>
          <dd className="mt-1.5 break-words">{user.name || t.notSet}</dd>
        </div>
        <div>
          <dt className="eyebrow text-ink-muted">{t.email}</dt>
          <dd className="mt-1.5">
            <span className="break-all">{user.email}</span>{" "}
            <span className="text-sm whitespace-nowrap text-ink-muted">{user.emailVerified ? t.verified : t.notVerified}</span>
          </dd>
        </div>
      </dl>

      {billing ? (
        <section
          aria-labelledby="credits-heading"
          className={`flex flex-wrap items-center justify-between gap-4 border p-5 ${
            billing.balance > 0 && billing.balance <= billing.lowCreditThreshold ? "border-champagne-deep/30 bg-cream/60" : "border-obsidian/10"
          }`}
        >
          <div>
            <h2 id="credits-heading" className="eyebrow flex items-center gap-3 text-ink-muted">
              {t.credits}
              {isPremiumStatus(billing.subscription?.status) ? <PremiumBadge planName={billing.subscription?.planName} /> : null}
            </h2>
            <p className="mt-1.5">
              <span className="font-display text-3xl">{billing.balance}</span>{" "}
              <span className="text-sm text-ink-muted">
                {billing.subscription ? t.plan(billing.subscription.planName) : t.neverExpire}
                {billing.balance > 0 && billing.balance <= billing.lowCreditThreshold ? t.runningLow : ""}
              </span>
            </p>
          </div>
          <CtaLink href="/billing" size="md">
            {billing.balance <= billing.lowCreditThreshold ? appText[locale].shell.buyCredits : t.viewCredits}
          </CtaLink>
        </section>
      ) : null}

      {/* Shop details and logo (the logo goes bottom-right on generated photos). */}
      {shop !== undefined ? (
        <section id="shop" className="scroll-mt-24 border-t border-obsidian/10 pt-8">
          <BusinessProfileForm profile={shop} />
        </section>
      ) : null}

      <section aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="recent-heading" className="font-display text-2xl font-medium">
            {t.recentHeading}
          </h2>
          <a href="/photos" className="text-sm font-medium underline decoration-champagne underline-offset-4">
            {tp.seeAllPhotos}
          </a>
          <CtaLink href="/create" size="md">
            {tp.newPhotoshoot}
          </CtaLink>
        </div>
        {recent === null ? (
          <p className="mt-4 text-sm text-ink-muted">{t.historyFailed}</p>
        ) : recent.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">{t.noneYet}</p>
        ) : (
          <ul className="mt-4 divide-y divide-obsidian/10 border-y border-obsidian/10">
            {recent.map((run) => (
              <RecentRow key={run.id} run={run} locale={locale} />
            ))}
          </ul>
        )}
      </section>

      <AccountActions />
    </div>
  );
}

function RecentRow({ run, locale }: { run: GenerationSummary; locale: Locale }) {
  const t = appText[locale].account;
  const tp = appText[locale].photo;
  const label = jewelleryLabel(run.jewelleryType, locale);
  const srName = run.jewelleryType ? label : tp.photo;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
      <span className="font-medium capitalize">{label}</span>
      <span className="text-ink-muted">
        {t.status[run.status]} · <time dateTime={run.createdAt.toISOString()}>{dateFormat[locale].format(run.createdAt)}</time>
        {run.hasImage ? (
          <>
            {" · "}
            <a href={`/api/generations/${run.id}/image`} target="_blank" rel="noopener noreferrer" className="text-obsidian underline-offset-4 hover:underline">
              {t.view}
              <span className="sr-only">{tp.opensNewTab(srName)}</span>
            </a>
            {" · "}
            <a href={`/api/generations/${run.id}/image?download=1`} className="text-obsidian underline-offset-4 hover:underline">
              {t.download}
              <span className="sr-only"> {srName}</span>
            </a>
          </>
        ) : null}
      </span>
    </li>
  );
}
