import { comparisonPairs } from "@/content/landing";
import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { ComparisonSlider } from "./ComparisonSlider";
import { Container, CtaLink, OutputCaption, Reveal, SectionHeading } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

export function BeforeAfterComparison({ locale }: { locale: Locale }) {
  const t = homeText[locale].comparison;
  return (
    <section aria-labelledby="transform-heading" className="relative bg-cream py-24 sm:py-32 lg:py-40">
      <Container className="grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-5">
          <SectionHeading
            id="transform-heading"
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
          <Reveal delay={0.15} className="mt-10 hidden lg:block">
            <ol className="space-y-5 border-l border-obsidian/15 pl-6 text-[0.95rem] leading-relaxed text-ink-muted">
              <li>
                <span className="font-medium text-obsidian">{t.beforeLabel}</span> {t.beforeText}
              </li>
              <li>
                <span className="font-medium text-obsidian">{t.afterLabel}</span> {t.afterText}
              </li>
            </ol>
            <CtaLink href={site.links.create} className="mt-10" {...trackAttrs("cta_clicked", { cta: "create", location: "comparison" })}>
              {t.cta}
            </CtaLink>
          </Reveal>
        </div>

        <Reveal className="lg:col-span-6 lg:col-start-7" distance={40} duration={1.3}>
          <ComparisonSlider pairs={comparisonPairs(locale)} />
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <OutputCaption>{t.caption}</OutputCaption>
            <p className="text-xs text-ink-muted">{t.hint}</p>
          </div>
          <CtaLink href={site.links.create} fullWidth className="mt-8 lg:hidden" {...trackAttrs("cta_clicked", { cta: "create", location: "comparison" })}>
            {t.cta}
          </CtaLink>
        </Reveal>
      </Container>
    </section>
  );
}
