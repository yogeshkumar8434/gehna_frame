import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { FlagGate } from "@/components/app/FlagGate";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container, CtaLink } from "@/components/landing/primitives";
import { findJewelleryPage, JEWELLERY_PAGES, jewelleryPageText } from "@/content/jewellery-pages";
import { site } from "@/content/site";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { languageAlternates, localizedHref, OG_LOCALE, type Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { photoshootText } from "@/i18n/messages/photoshoot";
import { showcaseText } from "@/i18n/messages/showcase";
import { loadBillingConfig, lowestPricePerPhoto } from "@/lib/billing/config";
import { trackAttrs } from "@/lib/posthog/events";

/**
 * One page per jewellery type, in English (/ai-jewellery-photoshoot/<slug>)
 * and Hindi (/hi/ai-jewellery-photoshoot/<slug>). Both routes are prerendered
 * for every slug.
 */
export function jewelleryTypeParams() {
  return JEWELLERY_PAGES.map((page) => ({ type: page.slug }));
}

export function jewelleryTypeMetadata(slug: string, locale: Locale): Metadata {
  const page = findJewelleryPage(slug);
  if (!page) return {};
  const text = jewelleryPageText(page, locale);
  const alternates = languageAlternates(`/ai-jewellery-photoshoot/${page.slug}`, locale);
  return {
    title: text.title,
    description: text.description,
    alternates,
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${text.title} | ${site.name}`,
      description: text.description,
      url: `${site.url}${alternates.canonical}`,
      locale: OG_LOCALE[locale],
    },
  };
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function JewelleryTypePage({ slug, locale }: { slug: string; locale: Locale }) {
  const page = findJewelleryPage(slug);
  if (!page) notFound();
  const text = jewelleryPageText(page, locale);
  const t = photoshootText[locale].type;
  const styles = commonText[locale].styles;
  const media = showcaseText[locale];
  const to = (href: string) => localizedHref(href, locale);
  const config = loadBillingConfig();
  const { trial } = config;
  const lowest = Math.floor(lowestPricePerPhoto(config));
  const others = JEWELLERY_PAGES.filter((p) => p.slug !== page.slug);
  const url = `${site.url}${to(`/ai-jewellery-photoshoot/${page.slug}`)}`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: `${site.url}${to("/")}` },
        { "@type": "ListItem", position: 2, name: t.section, item: `${site.url}${to("/ai-jewellery-photoshoot")}` },
        { "@type": "ListItem", position: 3, name: text.name, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: text.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory">
        <section className="pt-28 pb-20 sm:pt-36 sm:pb-24">
          <Container className="grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
                <NextLink href={to("/")} className="hover:text-obsidian">{t.home}</NextLink>
                {" / "}
                <NextLink href={to("/ai-jewellery-photoshoot")} className="hover:text-obsidian">{t.section}</NextLink>
                {" / "}
                <span aria-current="page">{text.name}</span>
              </nav>
              <h1 className="mt-6 font-display text-display-md leading-[1.05] font-medium">{text.h1}</h1>
              <p className="mt-6 text-[1.05rem] leading-relaxed text-ink-muted">{text.intro}</p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <CtaLink href={site.links.create} size="md" {...trackAttrs("cta_clicked", { cta: "create", location: `type-${page.slug}` })}>
                  {text.cta}
                </CtaLink>
                <NextLink href={to("/#pricing")} className="text-sm font-medium underline decoration-champagne underline-offset-4">
                  {t.fromPerPhoto(inr.format(lowest))}
                </NextLink>
              </div>
              {trial.enabled ? (
                <FlagGate flag="show-trial-pack">
                  <p className="mt-5 text-sm text-ink-muted">
                    {t.trial(trial.credits, inr.format(trial.priceInr))}
                  </p>
                </FlagGate>
              ) : null}
            </div>
            <div className="grid grid-cols-[0.8fr_1.2fr] items-end gap-3 sm:gap-4 lg:col-span-6">
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden border-4 border-white shadow-md">
                  <Image src={page.example.before.src} alt={media.pairs[page.exampleId].before} fill priority placeholder="blur" sizes="(min-width: 1024px) 20vw, 40vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-xs tracking-[0.12em] text-ink-muted uppercase">{t.before}</figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden shadow-xl">
                  <Image src={page.example.after.src} alt={media.pairs[page.exampleId].after} fill priority placeholder="blur" sizes="(min-width: 1024px) 30vw, 60vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-xs tracking-[0.12em] text-champagne-deep uppercase">{t.after(media.pairs[page.exampleId].style)}</figcaption>
              </figure>
            </div>
          </Container>
        </section>

        <section aria-labelledby="styles-heading" className="border-t border-obsidian/10 bg-white py-20 sm:py-24">
          <Container>
            <h2 id="styles-heading" className="font-display text-[2.25rem] leading-tight font-medium sm:text-[2.75rem]">
              {t.bestStyles(text.inHeading ?? text.name)}
            </h2>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {page.styles.map((id) => (
                <li key={id} className="border border-obsidian/10">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={STYLE_PREVIEWS[id].image} alt={media.styleAlts[id]} fill placeholder="blur" sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-xl font-medium">{styles[id].name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{styles[id].description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        <section aria-labelledby="tips-heading" className="py-20 sm:py-24">
          <Container className="grid gap-12 lg:grid-cols-2">
            <div>
              <h2 id="tips-heading" className="font-display text-[2.25rem] leading-tight font-medium">
                {t.howTo(text.inHeading ?? text.name)}
              </h2>
              <ul className="mt-6 space-y-3">
                {text.tips.map((tip) => (
                  <li key={tip} className="flex gap-3 leading-relaxed">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-champagne-deep" strokeWidth={2} />
                    {tip}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm">
                <NextLink href={to("/how-it-works")} className="font-medium underline decoration-champagne underline-offset-4">
                  {t.guide}
                </NextLink>
              </p>
            </div>
            <div>
              <h2 className="font-display text-[2.25rem] leading-tight font-medium">{t.questions}</h2>
              <dl className="mt-6 space-y-6">
                {text.faqs.map((f) => (
                  <div key={f.q}>
                    <dt className="font-medium">{f.q}</dt>
                    <dd className="mt-1 leading-relaxed text-ink-muted">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Container>
        </section>

        <section aria-labelledby="more-heading" className="border-t border-obsidian/10 bg-cream py-16">
          <Container>
            <h2 id="more-heading" className="eyebrow text-ink-muted">{t.more}</h2>
            <ul className="mt-5 flex flex-wrap gap-3">
              {others.map((p) => (
                <li key={p.slug}>
                  <NextLink href={to(`/ai-jewellery-photoshoot/${p.slug}`)} className="block border border-obsidian/15 bg-white px-4 py-2 text-sm hover:border-obsidian">
                    {jewelleryPageText(p, locale).name}
                  </NextLink>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      </main>
      <Footer anchorBase="/" locale={locale} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
