import NextLink from "next/link";
import { Check, Plus } from "lucide-react";
import { PLAN_INCLUSIONS } from "@/content/plans";
import { loadBillingConfig, savingsPercent } from "@/lib/billing/config";
import { PlanCard } from "./PlanCard";
import { Container, Reveal, SectionHeading } from "./primitives";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function PricingSection() {
  // Read at build/render time on the server from BILLING_* env variables.
  const { plans, topUp } = loadBillingConfig();
  const entry = plans[0];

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
              Simple plans. <em className="text-champagne-deep">Studio-quality results.</em>
            </>
          }
          description={`One credit = one finished photo. Plans start at ${inr.format(entry.priceInr)} a month, and the more you shoot, the less each photo costs.`}
        />


        <Reveal
          stagger={0.12}
          distance={32}
          className="mx-auto mt-16 grid max-w-xl gap-8 sm:mt-20 lg:max-w-6xl lg:grid-cols-3 lg:items-stretch lg:gap-0 lg:[&>*+*]:-ml-px"
        >
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              savings={savingsPercent(plan, entry)}
              ctaHref={`/billing?plan=${plan.id}`}
            />
          ))}
        </Reveal>

        <Reveal className="mx-auto mt-16 grid max-w-6xl gap-10 border-t border-obsidian/12 pt-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h3 className="eyebrow text-champagne-deep">Every plan includes</h3>
            <ul className="mt-5 grid gap-x-8 gap-y-3 text-[0.95rem] sm:grid-cols-2">
              {PLAN_INCLUSIONS.map((item) => (
                <li key={item} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.5} />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-ink-muted">
              Plans renew monthly. All payments are final.{" "}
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
                One-time payment, no subscription — credits never expire.
              </p>
            </div>
            <NextLink href="/billing" data-umami-event="buy-topup" data-umami-event-location="pricing" className="w-fit text-sm font-medium text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian">
              Buy a top-up pack
            </NextLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
