import { comparisonPairs } from "@/content/landing";
import { site } from "@/content/site";
import { ComparisonSlider } from "./ComparisonSlider";
import { Container, CtaLink, OutputCaption, Reveal, SectionHeading } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

export function BeforeAfterComparison() {
  return (
    <section aria-labelledby="transform-heading" className="relative bg-cream py-24 sm:py-32 lg:py-40">
      <Container className="grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-5">
          <SectionHeading
            id="transform-heading"
            eyebrow="The transformation"
            title={
              <>
                From ordinary photos to <em className="text-champagne-deep">extraordinary</em> presentation.
              </>
            }
            description="Five pieces photographed on shop counters and workbenches, and what GehnaFrame made of each one in five different styles."
          />
          <Reveal delay={0.15} className="mt-10 hidden lg:block">
            <ol className="space-y-5 border-l border-obsidian/15 pl-6 text-[0.95rem] leading-relaxed text-ink-muted">
              <li>
                <span className="font-medium text-obsidian">Before:</span> the photo that was uploaded, a
                quick phone shot with all its clutter.
              </li>
              <li>
                <span className="font-medium text-obsidian">After:</span> the image GehnaFrame generated
                from it, unretouched. Framed, lit and styled around the piece.
              </li>
            </ol>
            <CtaLink href={site.links.create} className="mt-10" {...trackAttrs("cta_clicked", { cta: "create", location: "comparison" })}>
              Try it with your jewellery
            </CtaLink>
          </Reveal>
        </div>

        <Reveal className="lg:col-span-6 lg:col-start-7" distance={40} duration={1.3}>
          <ComparisonSlider pairs={comparisonPairs} />
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <OutputCaption>Real GehnaFrame result from the photo shown as “Before”</OutputCaption>
            <p className="text-xs text-ink-muted">Drag, swipe or use the arrow keys.</p>
          </div>
          <CtaLink href={site.links.create} fullWidth className="mt-8 lg:hidden" {...trackAttrs("cta_clicked", { cta: "create", location: "comparison" })}>
            Try it with your jewellery
          </CtaLink>
        </Reveal>
      </Container>
    </section>
  );
}
