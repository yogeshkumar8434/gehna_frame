import NextLink from "next/link";
import { site } from "@/content/site";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { DEFAULT_LOCALE, localizedHref, type Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { Container, Wordmark } from "./primitives";

type FooterLink = { label: string; href: string | null };

/**
 * Site footer. `locale` is the page's language: links to public pages go to
 * the same language. `anchorBase` is "/" on pages other than the home page.
 */
export function Footer({ anchorBase = "", locale = DEFAULT_LOCALE }: { anchorBase?: string; locale?: Locale }) {
  const t = commonText[locale];
  const f = t.footer;
  const home = anchorBase ? localizedHref(anchorBase, locale) : "";
  const to = (href: string) => localizedHref(href, locale);
  const product: FooterLink[] = [
    { label: t.nav.howItWorks, href: `${home}#how-it-works` },
    { label: t.nav.gallery, href: `${home}#gallery` },
    { label: t.nav.features, href: `${home}#features` },
    { label: t.nav.pricing, href: to("/pricing") },
    { label: t.nav.faqs, href: `${home}#faq` },
  ];
  const start: FooterLink[] = [
    { label: f.startCreating, href: site.links.create },
    { label: f.signIn, href: site.links.signIn },
    { label: f.guide, href: to("/how-it-works") },
    { label: f.blog, href: "/blog" },
    { label: f.byType, href: to("/ai-jewellery-photoshoot") },
    { label: f.bulk, href: to("/custom-order") },
  ];
  // Unpublished links (null) are hidden until the pages exist.
  const company: FooterLink[] = [
    { label: f.contact, href: site.links.contact ? to(site.links.contact) : null },
    { label: f.privacy, href: site.links.privacy ? to(site.links.privacy) : null },
    { label: f.refund, href: site.links.refund ? to(site.links.refund) : null },
    { label: f.terms, href: site.links.terms ? to(site.links.terms) : null },
  ].filter((l) => l.href);

  const columns = [
    { title: f.product, links: product },
    { title: f.getStartedTitle, links: start },
    ...(company.length ? [{ title: f.company, links: company }] : []),
  ];

  return (
    <footer className="on-dark border-t border-ivory/10 bg-obsidian text-ivory">
      <Container className="grid gap-14 py-16 sm:py-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Wordmark tone="light" className="text-[2rem]" />
          <p className="mt-5 max-w-sm leading-relaxed text-taupe">{f.tagline}</p>
          <LanguageSwitch className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-full border border-ivory/25 px-4 text-[0.95rem] text-ivory/85 transition-colors hover:border-ivory hover:text-ivory" />
        </div>
        <nav aria-label={f.footerNav} className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow text-champagne">{col.title}</h2>
              <ul className="mt-5 space-y-1">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <NextLink
                      href={link.href!}
                      className="inline-flex min-h-10 items-center text-[0.95rem] text-ivory/75 transition-colors hover:text-ivory"
                    >
                      {link.label}
                    </NextLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </Container>
      <Container className="flex flex-col gap-3 border-t border-ivory/10 py-8 text-sm text-taupe/80 sm:flex-row sm:items-center sm:justify-between">
        <p>{f.rights(site.copyrightYear)}</p>
        <a href={`mailto:${site.email}`} className="transition-colors hover:text-ivory">
          {site.email}
        </a>
      </Container>
    </footer>
  );
}
