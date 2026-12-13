import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { FaqAccordion } from "./FaqAccordion";
import { Container, CtaLink, Reveal, SectionHeading } from "./primitives";

export function FAQSection({ locale }: { locale: Locale }) {
  const t = homeText[locale].faq;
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
            eyebrow={t.eyebrow}
            title={
              <>
                {t.title.a}
                <em className="text-champagne-deep">{t.title.em}</em>
                {t.title.b}
              </>
            }
            description={t.description}
          />
          <Reveal delay={0.1} className="mt-10">
            <CtaLink href={site.links.create} tone="outline-dark">
              {t.cta}
            </CtaLink>
          </Reveal>
        </div>
        <Reveal distance={24} className="lg:col-span-7 lg:col-start-6">
          <FaqAccordion items={t.items} />
        </Reveal>
      </Container>
    </section>
  );
}
