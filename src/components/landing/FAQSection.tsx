import { faqs } from "@/content/landing";
import { site } from "@/content/site";
import { FaqAccordion } from "./FaqAccordion";
import { Container, CtaLink, Reveal, SectionHeading } from "./primitives";

export function FAQSection() {
  return (
    <section
      id="faq"
      tabIndex={-1}
      aria-labelledby="faq-heading"
      className="border-t border-obsidian/10 bg-ivory py-24 outline-none sm:py-32 lg:py-40"
    >
      <Container className="grid gap-14 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <SectionHeading
            id="faq-heading"
            eyebrow="FAQs"
            title={
              <>
                Questions, <em className="text-champagne-deep">honestly answered.</em>
              </>
            }
            description="If you can't find what you're looking for, the quickest way to understand GehnaFrame is to try it with one of your pieces."
          />
          <Reveal delay={0.1} className="mt-10">
            <CtaLink href={site.links.create} tone="outline-dark">
              Try GehnaFrame
            </CtaLink>
          </Reveal>
        </div>
        <Reveal distance={24} className="lg:col-span-7 lg:col-start-6">
          <FaqAccordion items={faqs} />
        </Reveal>
      </Container>
    </section>
  );
}
