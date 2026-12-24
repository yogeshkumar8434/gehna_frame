import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense } from "react";
import { AlertCircle, ArrowRight, Coins, Images, LifeBuoy, Sparkles } from "lucide-react";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { CategoryImage } from "@/components/create/CategoryImage";
import { CtaLink } from "@/components/landing/primitives";
import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { appText, jewelleryLabel } from "@/i18n/messages/app";
import { commonText } from "@/i18n/messages/common";
import { getPreferredLocale } from "@/i18n/server";
import { JEWELLERY_CATEGORY_IDS } from "@/lib/agent/photo-options";
import { STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { requireSession } from "@/lib/auth/session";
import { loadBillingConfig } from "@/lib/billing/config";
import { getBillingSummary } from "@/lib/billing/service";
import { countPhotos, listPhotos } from "@/lib/db/generations";
import { PausedNotice } from "@/components/app/PausedNotice";
import { trackAttrs } from "@/lib/posthog/events";
import { getServerFlag } from "@/lib/posthog/flags-server";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export default function DashboardPage() {
  return (
    <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
      <div className="mx-auto w-full max-w-5xl">
        <Suspense fallback={<FormSkeleton rows={4} />}>
          <Dashboard />
        </Suspense>
      </div>
    </main>
  );
}

function styleName(id: string | null, locale: Locale) {
  return id && (STYLE_IDS as readonly string[]).includes(id) ? commonText[locale].styles[id as StyleId].name : null;
}

async function Dashboard() {
  const { user } = await requireSession("/dashboard");
  const [locale, summary, recent, total, generationPaused] = await Promise.all([
    getPreferredLocale(),
    getBillingSummary(user.id).catch(() => null),
    listPhotos(user.id, { limit: 4 }).catch(() => null),
    countPhotos(user.id).catch(() => null),
    getServerFlag("pause-generation", user.id),
  ]);
  const { trial } = loadBillingConfig();
  const firstName = (user.name || user.email).trim().split(/\s+/)[0];
  const balance = summary?.balance ?? null;
  const free = summary?.freeCredits ?? null;
  const empty = balance === 0;
  /** Free sign-up photos all used and nothing paid left: time to upgrade. */
  const freeUsedUp = empty && free !== null && free.left === 0;
  /** Only free credits left: no "running low" nag on a brand-new account. */
  const onlyFree = free !== null && balance !== null && balance > 0 && balance === free.left;
  const low = !onlyFree && balance !== null && balance > 0 && summary !== null && balance <= summary.lowCreditThreshold;
  const t = appText[locale].dashboard;
  const tp = appText[locale].photo;
  const trialPrice = inr.format(trial.priceInr);

  return (
    <>
      {freeUsedUp ? (
        <div role="status" className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-champagne bg-cream/70 px-5 py-4">
          <p className="flex items-start gap-3">
            <Sparkles aria-hidden className="mt-0.5 size-5 shrink-0 text-champagne-deep" strokeWidth={1.5} />
            <span>
              <span className="font-medium">{t.freeUsedTitle(free.granted)}</span>{" "}
              <span className="text-ink-muted">{t.freeUsedBody}</span>
            </span>
          </p>
          <CtaLink href="/billing" size="md" {...trackAttrs("cta_clicked", { cta: "upgrade-after-free", location: "dashboard" })}>
            {t.upgradeCta}
          </CtaLink>
        </div>
      ) : empty || low ? (
        <div role="status" className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-champagne bg-cream/70 px-5 py-4">
          <p className="flex items-start gap-3">
            <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-champagne-deep" strokeWidth={1.5} />
            <span>
              <span className="font-medium">
                {empty ? t.noCredits : t.runningLow(balance ?? 0)}
              </span>{" "}
              <span className="text-ink-muted">
                {empty && summary?.trialAvailable ? t.trialOffer(trial.credits, trialPrice) : t.perPhoto}
              </span>
            </span>
          </p>
          <CtaLink href="/billing" size="md">
            {empty && summary?.trialAvailable ? t.trialCta(trial.credits, trialPrice) : appText[locale].shell.buyCredits}
          </CtaLink>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-medium sm:text-6xl">
          {t.welcome} <em className="text-champagne-deep" data-private>{firstName}</em>
        </h1>
        {/* The contact page (form + email address) works for everyone; a mailto: link does nothing without a desktop mail app. */}
        <NextLink
          href={site.links.contact ?? "/contact"}
          className="flex items-center gap-2 border border-obsidian/20 px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase hover:border-obsidian"
        >
          <LifeBuoy aria-hidden className="size-4" strokeWidth={1.5} />
          {t.needHelp}
        </NextLink>
      </div>

      {/* Stats */}
      <dl className="mt-10 grid gap-4 sm:grid-cols-3">
        <Stat
          icon={<Coins aria-hidden className="size-5" strokeWidth={1.5} />}
          label={t.creditsLeft}
          value={balance ?? t.unavailable}
          href="/billing"
          linkLabel={appText[locale].shell.buyCredits}
        />
        <Stat icon={<Images aria-hidden className="size-5" strokeWidth={1.5} />} label={t.photosCreated} value={total ?? t.unavailable} href="/photos" linkLabel={t.seeAll} />
        {/* Credits are one-time packs now; only older accounts still have a monthly plan to manage. */}
        {free && free.left > 0 && !summary?.subscription ? (
          <Stat
            icon={<Sparkles aria-hidden className="size-5" strokeWidth={1.5} />}
            label={t.freeCreditsLeft}
            value={t.freeCreditsValue(free.left, free.granted)}
            href="/billing"
            linkLabel={t.upgradeCta}
          />
        ) : summary?.subscription ? (
          <Stat
            icon={<Sparkles aria-hidden className="size-5" strokeWidth={1.5} />}
            label={t.yourPlan}
            value={summary.subscription.planName}
            href="/billing"
            linkLabel={t.manage}
          />
        ) : (
          <Stat
            icon={<Sparkles aria-hidden className="size-5" strokeWidth={1.5} />}
            label={t.validity}
            value={t.noExpiry}
            href="/billing"
            linkLabel={appText[locale].shell.buyCredits}
          />
        )}
      </dl>
      {free && free.left > 0 ? <p className="mt-3 text-sm text-ink-muted">{t.freeCreditsNote}</p> : null}

      {/* Start a photo */}
      <section aria-labelledby="start-heading" className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="start-heading" className="font-display text-3xl font-medium">
            {t.startHeading}
          </h2>
          {generationPaused ? null : (
            <NextLink href="/create" className="flex items-center gap-1.5 text-sm font-medium underline decoration-champagne underline-offset-4">
              {t.openStudio} <ArrowRight aria-hidden className="size-4" />
            </NextLink>
          )}
        </div>
        {generationPaused ? (
          <div className="mt-6">
            <PausedNotice title={t.pausedTitle}>
              <p>{t.pausedBody}</p>
            </PausedNotice>
          </div>
        ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {JEWELLERY_CATEGORY_IDS.map((id) => (
            <li key={id}>
              <NextLink
                href={`/create?type=${id}`}
                {...trackAttrs("jewellery_type_selected", { type: id, source: "dashboard" })}
                className="group relative block aspect-square overflow-hidden bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian"
              >
                <CategoryImage id={id} sizes="(min-width: 1536px) 200px, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 45vw" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-obsidian/75 via-obsidian/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 text-ivory">
                  <span className="font-display text-xl leading-tight">{commonText[locale].categories[id].label}</span>
                  <ArrowRight aria-hidden className="mb-1 size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
              </NextLink>
            </li>
          ))}
        </ul>
        )}
      </section>

      {/* Recent photos */}
      <section aria-labelledby="recent-heading" className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="recent-heading" className="font-display text-3xl font-medium">
            {t.recentHeading}
          </h2>
          {recent && recent.photos.length > 0 ? (
            <NextLink href="/photos" className="text-sm font-medium underline decoration-champagne underline-offset-4">
              {tp.seeAllPhotos}
            </NextLink>
          ) : null}
        </div>
        {recent === null ? (
          <p className="mt-4 text-sm text-ink-muted">{tp.loadFailed}</p>
        ) : recent.photos.length === 0 ? (
          <div className="mt-6 border border-dashed border-obsidian/20 bg-white px-6 py-12 text-center">
            <p className="font-display text-2xl">{t.emptyTitle}</p>
            <p className="mt-2 text-sm text-ink-muted">{t.emptyBody}</p>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {recent.photos.map((photo) => (
              <li key={photo.id}>
                <a href={`/api/generations/${photo.id}/image`} target="_blank" rel="noopener noreferrer" className="group block">
                  <span className="block aspect-[4/5] overflow-hidden border border-obsidian/10 bg-cream">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, per-user image served by our API */}
                    <img data-private-media
                      src={`/api/generations/${photo.id}/image?variant=preview`}
                      alt={tp.alt(jewelleryLabel(photo.jewelleryType, locale))}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="mt-2 block truncate text-sm font-medium capitalize">{jewelleryLabel(photo.jewelleryType, locale)}</span>
                  <span className="block truncate text-xs text-ink-muted">{styleName(photo.style, locale) ?? ""}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ icon, label, value, href, linkLabel }: { icon: React.ReactNode; label: string; value: string | number; href: string; linkLabel: string }) {
  return (
    <div className="flex flex-col justify-between gap-4 border border-obsidian/10 bg-white p-5">
      <dt className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
        <span className="text-champagne-deep">{icon}</span>
        {label}
      </dt>
      <dd className="flex items-end justify-between gap-3">
        <span className="font-display text-4xl leading-none">{value}</span>
        <NextLink href={href} className="text-sm font-medium underline decoration-champagne underline-offset-4">
          {linkLabel}
        </NextLink>
      </dd>
    </div>
  );
}
