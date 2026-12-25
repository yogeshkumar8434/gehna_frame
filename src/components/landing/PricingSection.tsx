import NextLink from "next/link";
import { Check, Coins, Sparkles } from "lucide-react";
import { LANGUAGE_TAG, localizedHref, type Locale } from "@/i18n/config";
import { pricingText, withResolution } from "@/i18n/messages/pricing";
import { loadBillingConfig, lowestPricePerPhoto, pricePerPhoto, savingsPercent, wholeRupeesFloor } from "@/lib/billing/config";
import { CustomOrderCard, PlanCard } from "./PlanCard";
import { Container, Reveal, SectionHeading } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

/**
 * Home-page pricing (/ and /hi): the ₹1 trial offer, three one-time credit packs
 * and the Enterprise card. Packs are one-time payments; credits never expire.
 */
export function PricingSection({ locale = "en" }: { locale?: Locale }) {
  // Read on the server from BILLING_* env variables.
  const config = loadBillingConfig();
  const { plans, trial, resolution, freeSignupCredits } = config;
  const t = pricingText[locale];
  const inr = new Intl.NumberFormat(LANGUAGE_TAG[locale], { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const entry = plans[0];
  const lowest = inr.format(wholeRupeesFloor(lowestPricePerPhoto(config)));
  // The pack that gives the lowest per-photo price (explained under the heading).
  const cheapest = plans.reduce((best, plan) => (pricePerPhoto(plan) < pricePerPhoto(best) ? plan : best), plans[0]);

  return (
    <section id="pricing" tabIndex={-1} aria-labelledby="pricing-heading" className="bg-ivory py-24 outline-none sm:py-32 lg:py-40">
      <Container>
        <SectionHeading
          id="pricing-heading"
          align="center"
          eyebrow={t.eyebrow}
          title={
            <>
              {t.titleLead} <em className="text-champagne-deep">{t.titleEmphasis}</em>
            </>
          }
          description={t.description(resolution, lowest)}
        />
        <p className="mx-auto mt-4 max-w-2xl text-center text-sm text-ink-muted">
          {t.lowestNote(lowest, t.packs[cheapest.id].name, inr.format(cheapest.priceInr), cheapest.credits, inr.format(entry.priceInr))}
        </p>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[0.95rem] font-medium text-obsidian">
          {t.oneTime} <span className="font-normal text-ink-muted">{t.noSubscription}</span>
        </p>

        {/* First purchase: the trial pack, with a clear "no autopay" promise. Free sign-up photos only show if the trial is off. */}
        {trial.enabled || freeSignupCredits > 0 ? (
          <Reveal className="mx-auto mt-12 flex max-w-4xl flex-col items-start gap-4 border-2 border-champagne bg-cream/70 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="flex items-start gap-3 text-[1.05rem] leading-snug">
              <Sparkles aria-hidden className="mt-1 size-5 shrink-0 text-champagne-deep" strokeWidth={1.5} />
              <span>
                <span className="font-medium">{trial.enabled ? t.trial.lead(trial.credits, inr.format(trial.priceInr)) : t.free.lead(freeSignupCredits)}</span>{" "}
                <span className="text-ink-muted">{trial.enabled ? t.trial.sub : t.free.sub}</span>
              </span>
            </p>
            <NextLink
              href={trial.enabled ? "/billing" : "/sign-up"}
              {...trackAttrs("cta_clicked", { cta: trial.enabled ? "trial-pack" : "start-free", location: "pricing" })}
              className="cta-dark shrink-0 bg-obsidian px-6 py-3 text-sm font-medium text-ivory"
            >
              {trial.enabled ? t.trial.cta : t.free.cta}
            </NextLink>
          </Reveal>
        ) : null}

        <Reveal
          stagger={0.12}
          distance={32}
          className="mx-auto mt-16 grid max-w-xl gap-8 sm:mt-20 md:max-w-4xl md:grid-cols-2 xl:max-w-7xl xl:grid-cols-4 xl:items-stretch xl:gap-0 xl:[&>*+*]:-ml-px"
        >
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              locale={locale}
              resolution={resolution}
              plan={{ id: plan.id, priceInr: plan.priceInr, credits: plan.credits, recommended: plan.recommended }}
              savings={savingsPercent(plan, entry)}
              ctaHref={`/billing?plan=${plan.id}`}
            />
          ))}
          <CustomOrderCard locale={locale} />
        </Reveal>

        <Reveal className="mx-auto mt-16 grid max-w-6xl gap-10 border-t border-obsidian/12 pt-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h3 className="eyebrow text-champagne-deep">{t.inclusionsTitle}</h3>
            <ul className="mt-5 grid gap-x-8 gap-y-3 text-[0.95rem] sm:grid-cols-2">
              {withResolution(t.inclusions, resolution).map((item) => (
                <li key={item} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.5} />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-ink-muted">
              {t.finePrint}{" "}
              <NextLink href={localizedHref("/refund-policy", locale)} className="text-obsidian underline decoration-champagne underline-offset-4">
                {t.refundLink}
              </NextLink>
            </p>
          </div>

          <div className="flex flex-col justify-between gap-5 border border-obsidian/12 bg-cream p-7 lg:col-span-5">
            <div>
              <h3 className="flex items-center gap-2 font-display text-[1.6rem] leading-tight font-medium">
                <Coins aria-hidden className="size-5 text-champagne-deep" strokeWidth={1.5} />
                {t.howCredits.title}
              </h3>
              <ul className="mt-3 space-y-2 text-[0.95rem] leading-relaxed text-ink-muted">
                {t.howCredits.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <NextLink
              href="/billing"
              {...trackAttrs("cta_clicked", { cta: "see-credits", location: "pricing" })}
              className="w-fit text-sm font-medium text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian"
            >
              {t.howCredits.cta}
            </NextLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
