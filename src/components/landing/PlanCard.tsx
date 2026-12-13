"use client";

import NextLink from "next/link";
import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Check, PhoneCall } from "lucide-react";
import type { PlanId } from "@/content/plans";
import { LANGUAGE_TAG, localizedHref, type Locale } from "@/i18n/config";
import { pricingText, withResolution } from "@/i18n/messages/pricing";
import { trackAttrs } from "@/lib/posthog/events";

/** What the card needs (resolved on the server from env-configured billing). Text comes from pricingText[locale]. */
export type PlanCardData = {
  id: PlanId;
  priceInr: number;
  /** Credits in the pack (one-time, never expire). */
  credits: number;
  recommended: boolean;
};

const formatters = (locale: Locale) => ({
  inr: new Intl.NumberFormat(LANGUAGE_TAG[locale], { style: "currency", currency: "INR", maximumFractionDigits: 0 }),
  inrPaise: new Intl.NumberFormat(LANGUAGE_TAG[locale], { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }),
});

/** One one-time credit pack. `savings` is the whole-percent saving per photo vs the entry pack. */
export function PlanCard({
  plan,
  ctaHref,
  savings,
  resolution,
  locale = "en",
}: {
  plan: PlanCardData;
  ctaHref: string;
  savings: number | null;
  resolution: string;
  locale?: Locale;
}) {
  const t = pricingText[locale];
  const text = t.packs[plan.id];
  const { inr, inrPaise } = formatters(locale);
  const featured = plan.recommended;
  const muted = featured ? "text-taupe" : "text-ink-muted";

  return (
    <Card
      aria-labelledby={`plan-${plan.id}`}
      className={`relative flex h-full flex-col gap-0 rounded-none p-8 shadow-none sm:p-10 ${
        featured
          ? "on-dark border border-obsidian bg-obsidian text-ivory lg:-my-6 lg:py-16"
          : "border border-obsidian/12 bg-ivory text-obsidian"
      }`}
    >
      {text.badge ? (
        <span
          className={`absolute -top-3 left-8 px-3 py-1 text-[0.625rem] font-semibold tracking-[0.18em] uppercase sm:left-10 ${
            featured ? "bg-champagne text-obsidian lg:top-3" : "border border-champagne-deep/50 bg-ivory text-champagne-deep"
          }`}
        >
          {text.badge}
        </span>
      ) : null}

      <Card.Header className="flex flex-col items-start gap-0 p-0">
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <Card.Title
            id={`plan-${plan.id}`}
            className={`font-display text-[2rem] leading-none font-medium ${featured ? "text-ivory" : "text-obsidian"}`}
          >
            {text.name}
          </Card.Title>
        </div>
        <Card.Description className={`mt-4 min-h-12 text-[0.95rem] leading-relaxed ${muted}`}>{text.audience}</Card.Description>
      </Card.Header>

      <Card.Content className="mt-8 flex flex-1 flex-col p-0">
        <div className={`border-y py-6 ${featured ? "border-ivory/15" : "border-obsidian/12"}`}>
          <p className="font-display text-[2.75rem] leading-none font-medium">{inr.format(plan.priceInr)}</p>
          <p className={`mt-2 text-xs tracking-[0.12em] uppercase ${muted}`}>{t.pack.oneTimeLabel}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[0.95rem] font-medium">{t.pack.photos(plan.credits.toLocaleString(LANGUAGE_TAG[locale]))}</p>
            {savings ? (
              <Chip
                size="sm"
                className={`rounded-none border px-2.5 text-[0.625rem] font-semibold tracking-[0.16em] uppercase ${
                  featured ? "border-champagne/60 bg-transparent text-champagne" : "border-champagne-deep/40 bg-transparent text-champagne-deep"
                }`}
              >
                {t.pack.save(savings)}
              </Chip>
            ) : null}
          </div>
          <p className={`mt-1 text-sm ${muted}`}>
            {t.pack.perPhoto(inrPaise.format(plan.priceInr / plan.credits))} · {text.idealFor}
          </p>
        </div>

        {text.features.length > 0 ? (
          <ul className="mt-6 space-y-3 text-[0.95rem]">
            {withResolution(text.features, resolution).map((feature) => (
              <li key={feature} className="flex gap-3">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne" strokeWidth={1.5} />
                {feature}
              </li>
            ))}
          </ul>
        ) : null}
      </Card.Content>

      <Card.Footer className="mt-8 p-0">
        <NextLink
          href={ctaHref}
          aria-describedby={`plan-${plan.id}`}
          {...trackAttrs("cta_clicked", { cta: "choose-plan", location: "pricing", plan: plan.id })}
          className={`${buttonVariants({ variant: "primary", size: "lg", fullWidth: true })} min-h-12 font-medium ${
            featured ? "cta-light" : "cta-outline-dark"
          }`}
        >
          {t.pack.cta(text.name)}
        </NextLink>
      </Card.Footer>
    </Card>
  );
}

/** Fourth card in the pricing grid: bulk orders go through a call, not a fixed pack. */
export function CustomOrderCard({ locale = "en" }: { locale?: Locale }) {
  const t = pricingText[locale].enterprise;
  return (
    <Card
      aria-labelledby="plan-custom"
      className="relative flex h-full flex-col gap-0 rounded-none border border-champagne-deep/40 bg-cream p-8 text-obsidian shadow-none sm:p-10"
    >
      <Card.Header className="flex flex-col items-start gap-0 p-0">
        <Card.Title id="plan-custom" className="font-display text-[2rem] leading-none font-medium">
          {t.name}
        </Card.Title>
        <Card.Description className="mt-4 min-h-12 text-[0.95rem] leading-relaxed text-ink-muted">{t.audience}</Card.Description>
      </Card.Header>
      <Card.Content className="mt-8 flex flex-1 flex-col p-0">
        <div className="border-y border-obsidian/12 py-6">
          <p className="font-display text-[2.75rem] leading-none font-medium">{t.price}</p>
          <p className="mt-4 text-[0.95rem] font-medium">{t.headline}</p>
          <p className="mt-1 text-sm text-ink-muted">{t.sub}</p>
        </div>
        <ul className="mt-6 space-y-3 text-[0.95rem]">
          {t.features.map((feature) => (
            <li key={feature} className="flex gap-3">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.5} />
              {feature}
            </li>
          ))}
        </ul>
      </Card.Content>
      <Card.Footer className="mt-8 p-0">
        <NextLink
          href={localizedHref("/custom-order", locale)}
          {...trackAttrs("cta_clicked", { cta: "custom-order", location: "pricing" })}
          className={`${buttonVariants({ variant: "primary", size: "lg", fullWidth: true })} cta-dark min-h-12 gap-2 font-medium`}
        >
          <PhoneCall aria-hidden className="size-4" />
          {t.cta}
        </NextLink>
      </Card.Footer>
    </Card>
  );
}
