import NextLink from "next/link";
import { Check, Plus, Sparkles } from "lucide-react";
import { PLAN_INCLUSIONS } from "@/content/plans";
import { loadBillingConfig, lowestPricePerPhoto, pricePerPhoto, savingsPercent, wholeRupeesFloor } from "@/lib/billing/config";
import { CustomOrderCard, PlanCard } from "./PlanCard";
import { Container, Reveal, SectionHeading } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function PricingSection() {
  // Read at build/render time on the server from BILLING_* env variables.
  const config = loadBillingConfig();
  const { plans, topUp, trial, resolution } = config;
  const entry = plans[0];
  const lowest = wholeRupeesFloor(lowestPricePerPhoto(config));
  // The plan that gives the lowest per-photo price (explained under the heading).
  const cheapest = plans.reduce((best, plan) => (pricePerPhoto(plan) < pricePerPhoto(best) ? plan : best), plans[0]);

  return (
    <section
      id="pricing"
      tabIndex={-1}
      aria-labelledby="pricing-heading"
      className="bg-ivory py-24 outline-none sm:py-32 lg:py-40"
    >
      <Container>
        <SectionHeading
          id="pricing-heading"
          align="center"
          eyebrow="Pricing"
          title={
            <>
              Luxury jewellery photography. <em className="text-champagne-deep">Without the luxury price.</em>
            </>
          }
          description={`Turn your jewellery photos into professional ${resolution} images with AI. Premium jewellery photography from ${inr.format(lowest)} per photo. One credit is one finished photo.`}
        />
        <p className="mx-auto mt-4 max-w-2xl text-center text-sm text-ink-muted">
          {inr.format(lowest)} per photo is the {cheapest.name} plan ({inr.format(cheapest.priceInr)} for {cheapest.creditsPerMonth} photos a month) when
          you use all its monthly credits. Plans start at {inr.format(entry.priceInr)} a month.
        </p>

        {trial.enabled ? (
          <Reveal className="mx-auto mt-12 flex max-w-4xl flex-col items-start gap-4 border-2 border-champagne bg-cream/70 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="flex items-start gap-3 text-[1.05rem] leading-snug">
              <Sparkles aria-hidden className="mt-1 size-5 shrink-0 text-champagne-deep" strokeWidth={1.5} />
              <span>
                <span className="font-medium">New here? Try {trial.credits} photos for {inr.format(trial.priceInr)}.</span>{" "}
                <span className="text-ink-muted">One-time trial pack, no subscription. Once per account.</span>
              </span>
            </p>
            <NextLink
              href="/billing"
              {...trackAttrs("cta_clicked", { cta: "buy-trial", location: "pricing" })}
              className="cta-dark shrink-0 bg-obsidian px-6 py-3 text-sm font-medium text-ivory"
            >
              Get the trial pack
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
              plan={{
                id: plan.id,
                name: plan.name,
                audience: plan.audience,
                idealFor: plan.idealFor,
                features: plan.features,
                priceInr: plan.priceInr,
                creditsPerMonth: plan.creditsPerMonth,
                recommended: plan.recommended,
                badge: plan.badge,
              }}
              savings={savingsPercent(plan, entry)}
              ctaHref={`/billing?plan=${plan.id}`}
            />
          ))}
          <CustomOrderCard />
        </Reveal>

        <Reveal className="mx-auto mt-16 grid max-w-6xl gap-10 border-t border-obsidian/12 pt-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h3 className="eyebrow text-champagne-deep">Every plan includes</h3>
            <ul className="mt-5 grid gap-x-8 gap-y-3 text-[0.95rem] sm:grid-cols-2">
              {PLAN_INCLUSIONS.map((line) => line.replaceAll("{resolution}", resolution)).map((item) => (
                <li key={item} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.5} />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-ink-muted">
              Prices are in Indian rupees and are the full amount you pay, with no extra fees at checkout. Plans are billed monthly and renew
              automatically until you cancel; the trial and top-up packs are one-time payments. All payments are final.{" "}
              <NextLink href="/refund-policy" className="text-obsidian underline decoration-champagne underline-offset-4">
                Cancellation &amp; Refund Policy
              </NextLink>
            </p>
          </div>

          <div className="flex flex-col justify-between gap-5 border border-obsidian/12 bg-cream p-7 lg:col-span-5">
            <div>
              <h3 className="flex items-center gap-2 font-display text-[1.6rem] leading-tight font-medium">
                <Plus aria-hidden className="size-5 text-champagne-deep" strokeWidth={1.5} />
                Need a few more?
              </h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-muted">
                Top up any time: <span className="font-medium text-obsidian">{topUp.credits} photos for {inr.format(topUp.priceInr)}</span>.
                One-time payment, no subscription. Credits never expire.
              </p>
            </div>
            <NextLink href="/billing" {...trackAttrs("cta_clicked", { cta: "buy-topup", location: "pricing" })} className="w-fit text-sm font-medium text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian">
              Buy a top-up pack
            </NextLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
