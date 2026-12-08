import { loadBillingConfig } from "@/lib/billing/config";
import { PlanCard } from "./PlanCard";
import { Container, Reveal, SectionHeading } from "./primitives";

export function PricingSection() {
  // Read at build/render time on the server from BILLING_* env variables.
  const { plans, topUp, signupCredits } = loadBillingConfig();
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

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
              Beautiful jewellery photography, <em className="text-champagne-deep">made accessible.</em>
            </>
          }
          description={`One credit = one photo. Start with ${signupCredits} free credits, then pick a monthly plan.`}
        />

        <Reveal
          stagger={0.12}
          distance={32}
          className="mx-auto mt-16 grid max-w-xl gap-6 sm:mt-20 lg:max-w-6xl lg:grid-cols-3 lg:items-stretch lg:gap-0 lg:[&>*+*]:-ml-px"
        >
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} ctaHref={`/billing?plan=${plan.id}`} />
          ))}
        </Reveal>

        <p className="mx-auto mt-14 max-w-xl text-center text-sm text-ink-muted">
          Need a few more? Top up anytime: {topUp.credits} credits for {inr.format(topUp.priceInr)}. Unused credits never expire.
        </p>
      </Container>
    </section>
  );
}
