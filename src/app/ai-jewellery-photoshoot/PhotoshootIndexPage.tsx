import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container, CtaLink } from "@/components/landing/primitives";
import { JEWELLERY_PAGES, jewelleryPageText } from "@/content/jewellery-pages";
import { site } from "@/content/site";
import { languageAlternates, localizedHref, OG_LOCALE, type Locale } from "@/i18n/config";
import { photoshootText } from "@/i18n/messages/photoshoot";
import { showcaseText } from "@/i18n/messages/showcase";

/** /ai-jewellery-photoshoot and /hi/ai-jewellery-photoshoot. */
export function photoshootIndexMetadata(locale: Locale): Metadata {
  const t = photoshootText[locale].index;
  const alternates = languageAlternates("/ai-jewellery-photoshoot", locale);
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

export function PhotoshootIndexPage({ locale }: { locale: Locale }) {
  const t = photoshootText[locale].index;
  const media = showcaseText[locale];
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36">
        <Container>
          <p className="eyebrow text-champagne-deep">{t.eyebrow}</p>
          <h1 className="mt-5 max-w-3xl font-display text-display-md leading-[1.05] font-medium">
            {t.h1}
          </h1>
          <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-ink-muted">
            {t.intro}
          </p>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {JEWELLERY_PAGES.map((page) => (
              <li key={page.slug}>
                <NextLink href={localizedHref(`/ai-jewellery-photoshoot/${page.slug}`, locale)} className="group block border border-obsidian/10 bg-white">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={page.example.after.src} alt={media.pairs[page.exampleId].after} fill placeholder="blur" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </div>
                  <div className="flex items-center justify-between p-5">
                    <h2 className="font-display text-2xl font-medium">{jewelleryPageText(page, locale).name}</h2>
                    <ArrowRight aria-hidden className="size-5 text-champagne-deep transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
                  </div>
                </NextLink>
              </li>
            ))}
          </ul>
          <div className="mt-14">
            <CtaLink href={site.links.create} size="md">
              {t.start}
            </CtaLink>
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" locale={locale} />
    </>
  );
}
