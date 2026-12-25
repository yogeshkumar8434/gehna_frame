import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { HERO_PAIR, localizedPair } from "@/content/landing";
import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { photoshootText } from "@/i18n/messages/photoshoot";
import { loadBillingConfig } from "@/lib/billing/config";
import { Parallax } from "./Parallax";
import { Sparkles } from "./motion/Sparkles";
import { Container, CtaLink, OutputCaption } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

/** Per-word delay, matching the previous SplitText stagger (ms). */
const WORD_STAGGER_MS = 70;

/** One headline line: each word rises out of its own mask (CSS animation, see .hero-word). */
function HeadlineLine({ text, className = "", stagger = WORD_STAGGER_MS }: { text: string; className?: string; stagger?: number }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      {words.map((word, i) => (
        <span key={i}>
          <span className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
            <span className="hero-word inline-block" style={{ animationDelay: `${i * stagger}ms` }}>
              {word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

/** Delay helper for the copy below the headline (was Reveal delay 0.55 s, stagger 0.12 s). */
const riseDelay = (index: number) => ({ animationDelay: `${550 + index * 120}ms` });

export function HeroSection({ locale }: { locale: Locale }) {
  const t = homeText[locale];
  const hero = t.hero;
  const { trial } = loadBillingConfig();
  const [lineOne = "", lineTwo = ""] = hero.headline;
  const pair = localizedPair(HERO_PAIR, locale);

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
          {/* The eyebrow is part of the H1, so the heading names what we do ("AI jewellery photography"), not only the slogan. */}
          <h1 id="hero-heading" className="font-display text-display-xl font-medium tracking-[-0.02em] text-ivory">
            <span className="hero-rise mb-5 block sm:mb-7" style={{ "--rise": "12px" } as CSSProperties}>
              <span className="eyebrow flex items-center gap-3 text-champagne">
                <span aria-hidden className="h-px w-8 bg-champagne" />
                {hero.eyebrow}
              </span>
              <span className="sr-only">: </span>
            </span>
            {/* flex (not block) wrappers avoid the extra line-box gap under inline-block children */}
            <span className="flex">
              <HeadlineLine text={lineOne} className="pb-[0.08em]" />
            </span>{" "}
            <span className="flex">
              <HeadlineLine text={lineTwo} className="pr-[0.08em] pb-[0.12em] italic text-champagne" stagger={90} />
            </span>
          </h1>

          <div>
            <p style={riseDelay(0)} className="hero-rise mt-7 max-w-xl font-display text-[1.45rem] leading-snug text-ivory/90 italic sm:text-[1.7rem]">
              {hero.subheadline}
            </p>
            <p style={riseDelay(1)} className="hero-rise mt-5 max-w-lg text-[0.975rem] leading-relaxed text-taupe sm:text-base">
              {hero.description}
            </p>
            <div style={riseDelay(2)} className="hero-rise mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <CtaLink href={site.links.create} tone="light" className="w-full sm:w-auto" {...trackAttrs("cta_clicked", { cta: "create", location: "hero" })}>
                {hero.primaryCta}
              </CtaLink>
              <CtaLink href="#gallery" tone="outline-light" className="w-full sm:w-auto">
                {hero.secondaryCta}
                <ArrowDown aria-hidden className="size-4" strokeWidth={1.5} />
              </CtaLink>
            </div>
            <p style={riseDelay(3)} className="hero-rise mt-8 flex items-center gap-3 text-sm text-taupe">
              <span aria-hidden className="inline-block size-1.5 rotate-45 bg-champagne" />
              {hero.supportingLine}
            </p>
            {trial.enabled ? (
              <p style={riseDelay(4)} className="hero-rise mt-3 flex items-center gap-3 text-sm text-taupe">
                <span aria-hidden className="inline-block size-1.5 shrink-0 rotate-45 bg-champagne" />
                {photoshootText[locale].type.trial(trial.credits, `₹${trial.priceInr}`)}
              </p>
            ) : null}
          </div>
        </div>

        {/* The finished photograph, with the phone photo it was made from as an inset. */}
        <figure
          aria-labelledby="hero-pair-caption"
          className="absolute inset-x-0 top-0 h-[64svh] min-h-[26rem] sm:relative sm:inset-auto sm:mx-auto sm:h-auto sm:min-h-0 sm:w-full sm:max-w-md sm:pl-8 lg:col-span-5 lg:max-w-none lg:pl-12 xl:col-span-4 xl:col-start-8 xl:pl-0"
        >
          {/* Offset hairline frame — the "frame" in GehnaFrame. */}
          <div
            aria-hidden
            className="absolute hidden border border-champagne/45 sm:-inset-4 sm:left-4 sm:block sm:translate-x-5 sm:translate-y-5 lg:left-8 xl:-left-4"
          />
          <Sparkles />
          <Parallax className="photo-enter h-full bg-obsidian-soft sm:aspect-[4/5] sm:h-auto">
            <Image
              src={pair.after.src}
              alt={pair.after.alt}
              placeholder="blur"
              preload
              fetchPriority="high"
              sizes="(min-width: 1280px) 30vw, (min-width: 1024px) 36vw, (min-width: 640px) 26rem, 100vw"
              className="h-full w-full object-cover object-[55%_30%]"
            />
          </Parallax>
          {/* Phone-only fades: keep the navbar legible and melt the photo into the copy. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(23,22,19,0.55)_0%,rgba(23,22,19,0)_22%,rgba(23,22,19,0)_45%,rgba(23,22,19,0.85)_80%,#171613_100%)] sm:hidden"
          />

          <span className="absolute top-[4.75rem] left-4 flex flex-col gap-1 sm:top-5 sm:right-5 sm:left-auto sm:items-end">
            <span className="w-fit bg-champagne px-2.5 py-1 text-[0.625rem] font-semibold tracking-[0.18em] text-obsidian uppercase">
              {t.labels.after}
            </span>
            <span className="text-[0.6875rem] font-medium text-ivory drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
              GehnaFrame · {pair.style}
            </span>
          </span>

          {/* "Before" print, overlapping the frame like a photo laid on a desk. */}
          <div className="absolute top-[4.75rem] right-4 w-[27%] max-w-36 bg-ivory p-1 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.65)] sm:top-auto sm:right-auto sm:bottom-16 sm:-left-2 sm:w-[38%] sm:max-w-none sm:p-1.5 lg:-left-6 xl:-left-16">
            <div className="relative aspect-[4/5] overflow-hidden bg-cream">
              <Image
                src={pair.before.src}
                alt={pair.before.alt}
                placeholder="blur"
                sizes="(min-width: 1280px) 12vw, (min-width: 640px) 11rem, 27vw"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="flex items-center justify-between gap-2 px-1 pt-1.5 pb-0.5 text-[0.5625rem] font-semibold tracking-[0.16em] text-obsidian uppercase sm:text-[0.625rem]">
              {t.labels.before}
              <span className="hidden font-medium tracking-normal text-ink-muted normal-case sm:inline">{t.labels.phonePhoto}</span>
            </p>
          </div>

          <figcaption
            id="hero-pair-caption"
            className="hidden items-center justify-between gap-4 sm:mt-8 sm:flex"
          >
            <OutputCaption tone="dark">{hero.realResult}</OutputCaption>
            <span className="text-[0.6875rem] tracking-[0.14em] text-taupe/80 uppercase">{pair.piece}</span>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
