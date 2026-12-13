import type { Metadata } from "next";
import { Suspense } from "react";
import { Check, PhoneCall } from "lucide-react";
import { CallRequestForm } from "@/components/contact/CallRequestForm";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container } from "@/components/landing/primitives";
import { site } from "@/content/site";
import { EnquiryGate } from "@/app/contact/ContactPage";
import { languageAlternates, OG_LOCALE, type Locale } from "@/i18n/config";
import { contactText } from "@/i18n/messages/contact";

/** /custom-order and /hi/custom-order. */
export function customOrderMetadata(locale: Locale): Metadata {
  const t = contactText[locale].customOrder;
  const alternates = languageAlternates("/custom-order", locale);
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

export function CustomOrderPage({ locale }: { locale: Locale }) {
  const t = contactText[locale].customOrder;
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36 sm:pb-32">
        <Container className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="eyebrow flex items-center gap-3 text-champagne-deep">
              <span aria-hidden className="h-px w-8 bg-champagne" />
              {t.eyebrow}
            </p>
            <h1 className="mt-6 font-display text-display-md font-medium">
              {t.h1Lead}
              <em className="text-champagne-deep">{t.h1Em}</em>
            </h1>
            <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed text-ink-muted">
              {t.intro}
            </p>
            <ul className="mt-8 space-y-3">
              {t.points.map((p) => (
                <li key={p} className="flex gap-3 leading-relaxed">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-champagne-deep" strokeWidth={2} />
                  {p}
                </li>
              ))}
            </ul>
            <p className="mt-10 flex items-center gap-3 border-t border-obsidian/12 pt-8 text-sm text-ink-muted">
              <PhoneCall aria-hidden className="size-4 text-champagne-deep" strokeWidth={1.5} />
              {t.preferEmail}
              <a href={`mailto:${site.email}`} className="text-obsidian underline decoration-champagne underline-offset-4">
                {site.email}
              </a>
            </p>
          </div>
          <div className="border border-obsidian/10 bg-cream/60 p-6 sm:p-10 lg:col-span-7">
            <Suspense fallback={<CallRequestForm email={site.email} />}>
              <EnquiryGate locale={locale} form={<CallRequestForm email={site.email} />} />
            </Suspense>
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" locale={locale} />
    </>
  );
}
