import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { PausedNotice } from "@/components/app/PausedNotice";
import { ContactForm } from "@/components/contact/ContactForm";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container } from "@/components/landing/primitives";
import { site } from "@/content/site";
import { languageAlternates, OG_LOCALE, type Locale } from "@/i18n/config";
import { contactText } from "@/i18n/messages/contact";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { trackAttrs } from "@/lib/posthog/events";

/** /contact and /hi/contact. */
export function contactMetadata(locale: Locale): Metadata {
  const t = contactText[locale].contact;
  const alternates = languageAlternates("/contact", locale);
  return {
    title: t.title,
    description: t.description(site.email),
    alternates,
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${t.title} | ${site.name}`,
      description: t.description(site.email),
      url: `${site.url}${alternates.canonical}`,
      locale: OG_LOCALE[locale],
    },
  };
}

export function ContactPage({ locale }: { locale: Locale }) {
  const t = contactText[locale].contact;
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

            <div className="mt-10 border-t border-obsidian/12 pt-8">
              <p className="eyebrow text-champagne-deep">{t.emailDirect}</p>
              <a
                href={`mailto:${site.email}`}
                {...trackAttrs("contact_email_clicked", { location: "contact" })}
                className="mt-3 inline-flex items-center gap-3 font-display text-[1.6rem] text-obsidian underline decoration-champagne/60 underline-offset-[6px] hover:decoration-obsidian"
              >
                <Mail aria-hidden className="size-5 text-champagne-deep" strokeWidth={1.5} />
                {site.email}
              </a>
              <p className="mt-3 text-sm text-ink-muted">{t.accountNote}</p>
            </div>
          </div>

          <div className="border border-obsidian/10 bg-cream/60 p-6 sm:p-10 lg:col-span-7">
            <Suspense fallback={<ContactForm email={site.email} />}>
              <EnquiryGate locale={locale} form={<ContactForm email={site.email} />} />
            </Suspense>
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" locale={locale} />
    </>
  );
}

/**
 * "pause-enquiries" kill switch, checked at request time. The form itself is
 * the fallback, so the page stays prerendered and fast; when paused the form is
 * swapped for a note (the server action refuses submissions as well).
 */
export async function EnquiryGate({ form, locale }: { form: ReactNode; locale: Locale }) {
  await connection();
  if (!(await getServerFlag("pause-enquiries"))) return form;
  const t = contactText[locale].paused;
  return (
    <PausedNotice title={t.title}>
      <p>
        {t.before}
        <a href={`mailto:${site.email}`} className="text-obsidian underline decoration-champagne underline-offset-4">
          {site.email}
        </a>
        {t.after}
      </p>
    </PausedNotice>
  );
}
