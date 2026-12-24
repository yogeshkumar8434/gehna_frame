import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { Check, X } from "lucide-react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { ProductDemo } from "@/components/landing/ProductDemo";
import { Container, CtaLink } from "@/components/landing/primitives";
import { showcasePairs, type ShowcaseId } from "@/content/media";
import { site } from "@/content/site";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { languageAlternates, localizedHref, OG_LOCALE, type Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { howItWorksText } from "@/i18n/messages/how-it-works";
import { showcaseText } from "@/i18n/messages/showcase";
import { STYLE_IDS } from "@/lib/agent/photography-styles";
import { loadBillingConfig } from "@/lib/billing/config";

/** The /how-it-works guide, in English and Hindi (/hi/how-it-works). */

const PATH = "/how-it-works";

export function howItWorksMetadata(locale: Locale): Metadata {
  const t = howItWorksText[locale];
  const alternates = languageAlternates(PATH, locale);
  return {
    title: t.title,
    description: t.description,
    alternates,
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${t.title} | ${site.name}`,
      description: t.description,
      url: `${site.url}${alternates.canonical}`,
      locale: OG_LOCALE[locale],
    },
  };
}

const EXAMPLES: ShowcaseId[] = ["choker", "ring", "kada"];

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function howToJsonLd(locale: Locale) {
  const t = howItWorksText[locale];
  const url = `${site.url}${localizedHref(PATH, locale)}`;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t.title,
    description: t.description,
    inLanguage: locale === "hi" ? "hi-IN" : "en-IN",
    totalTime: "PT2M",
    tool: [{ "@type": "HowToTool", name: t.toolName }],
    step: t.steps.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.title,
      text: s.body,
      url: `${url}#step-${i + 1}`,
    })),
  };
}

export function HowItWorksPage({ locale }: { locale: Locale }) {
  const t = howItWorksText[locale];
  const common = commonText[locale];
  const media = showcaseText[locale];
  const { plans, freeSignupCredits } = loadBillingConfig();
  const ctaBody = t.ctaBody({
    // The trial pack is hidden behind the "show-trial-pack" PostHog flag; this page is static, so it never mentions it.
    trial: null,
    fromPack: inr.format(Math.min(...plans.map((p) => p.priceInr))),
    freePhotos: freeSignupCredits,
  });
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory">
        {/* Intro + walkthrough */}
        <section className="pt-28 pb-20 sm:pt-36 sm:pb-28">
          <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <p className="eyebrow flex items-center gap-3 text-champagne-deep">
                <span aria-hidden className="h-px w-8 bg-champagne" />
                {t.eyebrow}
              </p>
              <h1 className="mt-6 font-display text-display-md leading-[1.05] font-medium">
                {t.h1Lead}
                <em className="text-champagne-deep">{t.h1Em}</em>
                {t.h1Tail}
              </h1>
              <p className="mt-6 text-[1.05rem] leading-relaxed text-ink-muted">
                {t.intro}
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <CtaLink href={site.links.create} size="md">
                  {t.createFirst}
                </CtaLink>
                <NextLink href={localizedHref("/#pricing", locale)} className="text-sm font-medium underline decoration-champagne underline-offset-4">
                  {t.seePricing}
                </NextLink>
              </div>
            </div>
            <ProductDemo className="lg:col-span-7" />
          </Container>
        </section>

        {/* Steps */}
        <section aria-labelledby="steps-heading" className="border-t border-obsidian/10 bg-white py-20 sm:py-28">
          <Container>
            <h2 id="steps-heading" className="max-w-2xl font-display text-[2.5rem] leading-tight font-medium sm:text-5xl">
              {t.stepsHeading}
            </h2>
            <ol className="mt-14 grid gap-12 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {t.steps.map((step, i) => (
                <li key={step.title} id={`step-${i + 1}`} className="scroll-mt-28">
                  <StepVisual index={i} locale={locale} />
                  <p aria-hidden className="mt-7 font-display text-[2.75rem] leading-none text-champagne italic">
                    0{i + 1}
                  </p>
                  <h3 className="mt-3 font-display text-[1.6rem] leading-tight font-medium">{step.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        {/* Tips */}
        <section aria-labelledby="tips-heading" className="py-20 sm:py-28">
          <Container className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="tips-heading" className="font-display text-[2.5rem] leading-tight font-medium">
                {t.tipsHeading}
              </h2>
              <p className="mt-4 leading-relaxed text-ink-muted">
                {t.tipsIntro}
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-8">
              <TipList title={t.doTitle} items={t.do} good />
              <TipList title={t.dontTitle} items={t.dont} />
            </div>
          </Container>
        </section>

        {/* Styles */}
        <section aria-labelledby="styles-heading" className="border-t border-obsidian/10 bg-cream py-20 sm:py-28">
          <Container>
            <h2 id="styles-heading" className="font-display text-[2.5rem] leading-tight font-medium sm:text-5xl">
              {t.stylesHeading}
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink-muted">
              {t.stylesIntro}
            </p>
            <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {STYLE_IDS.map((id) => {
                const style = common.styles[id];
                return (
                  <li key={id} className="border border-obsidian/10 bg-white">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Image
                        src={STYLE_PREVIEWS[id].image}
                        alt={media.styleAlts[id]}
                        fill
                        placeholder="blur"
                        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <h3 className="font-display text-[1.5rem] leading-tight font-medium">{style.name}</h3>
                      <p className="mt-1 text-xs tracking-[0.14em] text-champagne-deep uppercase">{style.tagline}</p>
                      <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-muted">{style.description}</p>
                      <p className="mt-3 text-sm text-ink-muted">
                        <span className="font-medium text-obsidian">{t.bestFor}</span>
                        {t.bestForByStyle[id]}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>

        {/* Examples */}
        <section aria-labelledby="examples-heading" className="py-20 sm:py-28">
          <Container>
            <h2 id="examples-heading" className="font-display text-[2.5rem] leading-tight font-medium sm:text-5xl">
              {t.examplesHeading}
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink-muted">
              {t.examplesIntro}
            </p>
            <ul className="mt-12 grid gap-10 md:grid-cols-3">
              {EXAMPLES.map((id) => {
                const pair = showcasePairs[id];
                const text = media.pairs[id];
                return (
                  <li key={id}>
                    <div className="grid grid-cols-2 gap-2">
                      <figure>
                        <div className="relative aspect-[4/5] overflow-hidden">
                          <Image src={pair.before.src} alt={text.before} fill placeholder="blur" sizes="(min-width: 768px) 15vw, 50vw" className="object-cover" />
                        </div>
                        <figcaption className="mt-2 text-xs tracking-[0.12em] text-ink-muted uppercase">{t.before}</figcaption>
                      </figure>
                      <figure>
                        <div className="relative aspect-[4/5] overflow-hidden">
                          <Image src={pair.after.src} alt={text.after} fill placeholder="blur" sizes="(min-width: 768px) 15vw, 50vw" className="object-cover" />
                        </div>
                        <figcaption className="mt-2 text-xs tracking-[0.12em] text-champagne-deep uppercase">{t.after}</figcaption>
                      </figure>
                    </div>
                    <p className="mt-3 font-display text-xl">{text.piece}</p>
                    <p className="text-sm text-ink-muted">{text.style}</p>
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>

        {/* CTA */}
        <section className="on-dark bg-obsidian py-20 text-ivory sm:py-24">
          <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-[2.25rem] leading-tight font-medium sm:text-[2.75rem]">
                {t.ctaHeading}
              </h2>
              <p className="mt-3 max-w-xl text-taupe">
                {ctaBody}
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <CtaLink href={site.links.create} tone="light" size="md">
                {t.startCreating}
              </CtaLink>
              <CtaLink href={localizedHref("/#pricing", locale)} tone="outline-light" size="md">
                {t.viewPacks}
              </CtaLink>
            </div>
          </Container>
        </section>
      </main>
      <Footer anchorBase="/" locale={locale} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd(locale)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}

function TipList({ title, items, good = false }: { title: string; items: readonly string[]; good?: boolean }) {
  const Icon = good ? Check : X;
  return (
    <div className="border border-obsidian/10 bg-white p-7">
      <h3 className={`eyebrow ${good ? "text-champagne-deep" : "text-ink-muted"}`}>{title}</h3>
      <ul className="mt-5 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 leading-relaxed">
            <Icon aria-hidden className={`mt-1 size-4 shrink-0 ${good ? "text-champagne-deep" : "text-ink-muted"}`} strokeWidth={2} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A small illustration for each step, using real GehnaFrame images. */
function StepVisual({ index, locale }: { index: number; locale: Locale }) {
  const t = howItWorksText[locale];
  const pair = showcasePairs.jhumkaRoyal;
  const text = showcaseText[locale].pairs.jhumkaRoyal;
  const frame = "relative aspect-[4/5] overflow-hidden border border-obsidian/10";
  if (index === 0) {
    return (
      <div className={frame}>
        <Image src={pair.before.src} alt={t.stepUploadAlt} fill placeholder="blur" sizes="(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className={`${frame} grid grid-cols-2 grid-rows-3 gap-1 bg-cream p-1`}>
        {STYLE_IDS.map((id) => (
          <div key={id} className={`relative overflow-hidden ${id === "royal_rajasthan" ? "ring-2 ring-champagne" : ""}`}>
            <Image src={STYLE_PREVIEWS[id].image} alt="" fill sizes="12vw" className="object-cover" />
          </div>
        ))}
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className={`${frame} bg-obsidian`}>
        <Image src={pair.after.src} alt="" fill sizes="(min-width: 1024px) 22vw, 100vw" className="scale-105 object-cover opacity-45 blur-sm" />
        <div className="absolute inset-x-5 bottom-5 space-y-2 text-sm text-ivory">
          {t.working.map((line) => (
            <p key={line} className="flex items-center gap-2">
              <Check aria-hidden className="size-4 text-champagne" /> {line}
            </p>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={frame}>
      <Image src={pair.after.src} alt={text.after} fill placeholder="blur" sizes="(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
      <span className="absolute top-3 left-3 bg-obsidian/80 px-2 py-1 text-[0.65rem] tracking-[0.12em] text-champagne uppercase">
        {text.style}
      </span>
    </div>
  );
}
