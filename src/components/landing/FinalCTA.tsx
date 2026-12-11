import Image from "next/image";
import SplitText from "@/components/reactbits/SplitText";
import { finalCta } from "@/content/landing";
import { site } from "@/content/site";
import { Container, CtaLink, OutputCaption, Reveal } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

export function FinalCTA() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="on-dark relative isolate overflow-hidden bg-obsidian text-ivory"
    >
      <Container className="grid items-center gap-12 py-24 sm:py-32 lg:grid-cols-12 lg:gap-12 lg:py-36">
        <div className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-3 text-champagne">
            <span aria-hidden className="h-px w-8 bg-champagne" />
            Begin
          </p>
          <h2
            id="final-cta-heading"
            className="mt-7 font-display text-display-lg font-medium tracking-[-0.01em] text-ivory"
          >
            <SplitText
              text={finalCta.headline}
              tag="span"
              splitType="words"
              mask
              textAlign="left"
              duration={1.2}
              delay={45}
              ease="power4.out"
              from={{ yPercent: 110, opacity: 0 }}
              to={{ yPercent: 0, opacity: 1 }}
              className="pb-[0.1em]"
            />
          </h2>
          <Reveal delay={0.35} distance={16}>
            <p className="mt-6 max-w-md font-display text-[1.45rem] leading-snug text-taupe italic sm:text-[1.6rem]">
              {finalCta.body}
            </p>
            <CtaLink href={site.links.create} tone="light" className="mt-10 w-full sm:w-auto" {...trackAttrs("cta_clicked", { cta: "create", location: "final" })}>
              {finalCta.cta}
            </CtaLink>
          </Reveal>
        </div>

        <Reveal distance={40} duration={1.4} className="lg:col-span-4 lg:col-start-9">
          <figure className="relative mx-auto max-w-sm lg:max-w-none">
            <div
              aria-hidden
              className="absolute -inset-3 -translate-x-3 translate-y-3 border border-champagne/45 sm:-inset-4 sm:-translate-x-5 sm:translate-y-5"
            />
            <div className="relative aspect-[4/5] overflow-hidden bg-obsidian-soft">
              <Image
                src={finalCta.pair.after.src}
                alt={finalCta.pair.after.alt}
                placeholder="blur"
                sizes="(min-width: 1024px) 28vw, (min-width: 640px) 24rem, 88vw"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-8">
              <OutputCaption tone="dark">
                Generated with GehnaFrame · {finalCta.pair.piece} · {finalCta.pair.style}
              </OutputCaption>
            </figcaption>
          </figure>
        </Reveal>
      </Container>
    </section>
  );
}
