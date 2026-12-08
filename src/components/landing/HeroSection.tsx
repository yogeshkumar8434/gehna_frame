import Image from "next/image";
import { ArrowDown } from "lucide-react";
import SplitText from "@/components/reactbits/SplitText";
import { hero } from "@/content/landing";
import { site } from "@/content/site";
import { Parallax } from "./Parallax";
import { Container, CtaLink, OutputCaption, Reveal } from "./primitives";

const headlineMotion = {
  splitType: "words" as const,
  mask: true,
  trigger: "load" as const,
  textAlign: "left" as const,
  duration: 1.25,
  delay: 70,
  ease: "power4.out",
  from: { yPercent: 110, opacity: 0 },
  to: { yPercent: 0, opacity: 1 },
};

export function HeroSection() {
  const [lineOne, lineTwo] = hero.headline;

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="on-dark relative isolate overflow-hidden bg-obsidian text-ivory"
    >
      {/* Warm vignette — a single, quiet light source behind the photograph. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_78%_45%,rgba(180,154,105,0.16),transparent_70%)]"
      />

      {/*
        Phones: the photograph is a full-bleed backdrop at the top and the copy sits over its faded edge.
        ≥640px: classic two-part layout. One <figure>/<img> serves both, so only one image is downloaded.
      */}
      <Container className="relative grid items-center gap-12 pt-[max(40svh,16rem)] pb-16 sm:pt-32 lg:min-h-[100svh] lg:grid-cols-12 lg:gap-10 lg:pt-28 lg:pb-20">
        {/* Copy */}
        <div className="relative z-10 lg:col-span-7 xl:col-span-6">
          <Reveal trigger="mount" distance={12} duration={1.2} className="hidden sm:block">
            <p className="eyebrow flex items-center gap-3 text-champagne">
              <span aria-hidden className="h-px w-8 bg-champagne" />
              {hero.eyebrow}
            </p>
          </Reveal>

          <h1
            id="hero-heading"
            className="font-display text-display-xl font-medium tracking-[-0.02em] text-ivory sm:mt-7"
          >
            {/* flex (not block) wrappers avoid the extra line-box gap under inline-block children */}
            <span className="flex">
              <SplitText text={lineOne} tag="span" className="pb-[0.08em]" {...headlineMotion} />
            </span>{" "}
            <span className="flex">
              <SplitText
                text={lineTwo}
                tag="span"
                className="pr-[0.08em] pb-[0.12em] italic text-champagne"
                {...headlineMotion}
                delay={90}
              />
            </span>
          </h1>

          <Reveal trigger="mount" delay={0.55} stagger={0.12} distance={18} duration={1.2}>
            <p className="mt-7 max-w-xl font-display text-[1.45rem] leading-snug text-ivory/90 italic sm:text-[1.7rem]">
              {hero.subheadline}
            </p>
            <p className="mt-5 max-w-lg text-[0.975rem] leading-relaxed text-taupe sm:text-base">
              {hero.description}
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <CtaLink href={site.links.create} tone="light" className="w-full sm:w-auto">
                {hero.primaryCta}
              </CtaLink>
              <CtaLink href={hero.secondaryCta.href} tone="outline-light" className="w-full sm:w-auto">
                {hero.secondaryCta.label}
                <ArrowDown aria-hidden className="size-4" strokeWidth={1.5} />
              </CtaLink>
            </div>
            <p className="mt-8 flex items-center gap-3 text-sm text-taupe">
              <span aria-hidden className="inline-block size-1.5 rotate-45 bg-champagne" />
              {hero.supportingLine}
            </p>
          </Reveal>
        </div>

        {/* Photograph */}
        <figure className="absolute inset-x-0 top-0 h-[64svh] min-h-[26rem] sm:relative sm:inset-auto sm:mx-auto sm:h-auto sm:min-h-0 sm:w-full sm:max-w-lg lg:col-span-5 lg:max-w-none xl:col-start-8">
          {/* Offset hairline frame — the "frame" in GehnaFrame. */}
          <div
            aria-hidden
            className="absolute hidden border border-champagne/45 sm:-inset-4 sm:block sm:translate-x-5 sm:translate-y-5"
          />
          <Parallax className="photo-enter h-full bg-obsidian-soft sm:aspect-[4/5] sm:h-auto lg:aspect-auto lg:h-[min(78svh,52rem)]">
            <Image
              src={hero.image.src}
              alt={hero.image.alt}
              placeholder="blur"
              preload
              fetchPriority="high"
              sizes="(min-width: 1280px) 36vw, (min-width: 1024px) 40vw, (min-width: 640px) 32rem, 100vw"
              className="h-full w-full object-cover object-[60%_38%] sm:object-[50%_40%]"
            />
          </Parallax>
          {/* Phone-only fades: keep the navbar legible and melt the photo into the copy. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(23,22,19,0.55)_0%,rgba(23,22,19,0)_22%,rgba(23,22,19,0)_45%,rgba(23,22,19,0.85)_80%,#171613_100%)] sm:hidden"
          />
          <figcaption className="absolute top-[4.75rem] left-5 flex items-center justify-between gap-4 sm:static sm:mt-8">
            <OutputCaption tone="dark">Generated with GehnaFrame</OutputCaption>
            <span className="hidden text-[0.6875rem] tracking-[0.14em] text-taupe/80 uppercase sm:inline">
              Jhumka earrings
            </span>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
