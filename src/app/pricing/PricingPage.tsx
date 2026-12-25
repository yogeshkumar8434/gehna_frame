import type { Metadata } from "next";
import NextLink from "next/link";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { PricingSection } from "@/components/landing/PricingSection";
import { Container } from "@/components/landing/primitives";
import { site } from "@/content/site";
import { languageAlternates, localizedHref, OG_LOCALE, type Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { pricingPageText } from "@/i18n/messages/pricing-page";

/**
 * The pricing FAQ reuses the home page's answers (same wording, one source of
 * truth): these are the questions about credits, the trial, charges and refunds.
 */
const PRICING_FAQ = ["How do image credits work?", "Is there a trial pack, and is there any autopay?", "Are there any extra charges?", "Can I get a refund?"];

export function pricingFaqs(locale: Locale) {
  const english = homeText.en.faq.items;
  return PRICING_FAQ.map((question) => english.findIndex((item) => item.question === question))
    .filter((index) => index >= 0)
    .map((index) => homeText[locale].faq.items[index]);
}

/** /pricing and /hi/pricing. */
export function pricingMetadata(locale: Locale): Metadata {
  const t = pricingPageText[locale];
  const alternates = languageAlternates("/pricing", locale);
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

export function PricingPage({ locale }: { locale: Locale }) {
  const t = pricingPageText[locale];
  const to = (href: string) => localizedHref(href, locale);
  const faqs = pricingFaqs(locale);
  const home = locale === "en" ? site.url : `${site.url}${to("/")}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t.breadcrumbHome, item: home },
      { "@type": "ListItem", position: 2, name: t.h1, item: `${site.url}${to("/pricing")}` },
    ],
  };

  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory">
        <Container className="pt-32 sm:pt-40">
          <p className="eyebrow flex items-center gap-3 text-champagne-deep">
            <span aria-hidden className="h-px w-8 bg-champagne" />
            {t.eyebrow}
          </p>
          <h1 className="mt-6 max-w-3xl font-display text-display-md font-medium">{t.h1}</h1>
          <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-ink-muted">{t.intro}</p>
        </Container>

        <PricingSection locale={locale} />

        <Container className="grid gap-14 pb-24 sm:pb-32 lg:grid-cols-12">
          <section aria-labelledby="pricing-faq" className="lg:col-span-8">
            <h2 id="pricing-faq" className="font-display text-3xl text-obsidian">
              {t.faqHeading}
            </h2>
            <dl className="mt-8 divide-y divide-obsidian/10 border-y border-obsidian/10">
              {faqs.map((f) => (
                <div key={f.question} className="py-6">
                  <dt className="font-display text-xl text-obsidian">{f.question}</dt>
                  <dd className="mt-2 max-w-3xl leading-relaxed text-ink-muted">{f.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
          <nav aria-labelledby="pricing-next" className="lg:col-span-4">
            <h2 id="pricing-next" className="eyebrow text-champagne-deep">
              {t.next}
            </h2>
            <ul className="mt-5 space-y-4">
              <li>
                <NextLink href={to("/how-it-works")} className="text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian">
                  {t.links.how}
                </NextLink>
              </li>
              <li>
                <NextLink href={to("/ai-jewellery-photoshoot")} className="text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian">
                  {t.links.types}
                </NextLink>
              </li>
              <li>
                <NextLink href={to("/contact")} className="text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian">
                  {t.links.contact}
                </NextLink>
              </li>
            </ul>
          </nav>
        </Container>
      </main>
      <Footer locale={locale} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
