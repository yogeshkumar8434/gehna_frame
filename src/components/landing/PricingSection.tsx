import { plans } from "@/content/landing";
import { site } from "@/content/site";
import { PlanCard } from "./PlanCard";
import { Container, Reveal, SectionHeading } from "./primitives";

export function PricingSection() {
  const anyPriced = plans.some((p) => p.priceInr != null);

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
          description={
            anyPriced
              ? "Simple plans based on image credits."
              : "Plans will be based on image credits. Final prices and credit allowances will be published here before paid plans launch — until then, you can start creating today."
          }
        />

        <Reveal
          stagger={0.12}
          distance={32}
          className="mx-auto mt-16 grid max-w-xl gap-6 sm:mt-20 lg:max-w-6xl lg:grid-cols-3 lg:items-stretch lg:gap-0 lg:[&>*+*]:-ml-px"
        >
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} ctaHref={site.links.create} />
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
