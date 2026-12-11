import NextLink from "next/link";
import { navItems, site } from "@/content/site";
import { Container, Wordmark } from "./primitives";

type FooterLink = { label: string; href: string | null };

/** `lang="hi"` on the Hindi page swaps the language link to point back to English. */
export function Footer({ anchorBase = "", lang = "en" }: { anchorBase?: string; lang?: "en" | "hi" }) {
  const product: FooterLink[] = navItems.map((item) => ({ label: item.label, href: `${anchorBase}${item.href}` }));
  const start: FooterLink[] = [
    { label: "Start creating", href: site.links.create },
    { label: "Sign in", href: site.links.signIn },
    { label: "Pricing", href: `${anchorBase}#pricing` },
    { label: "How it works guide", href: "/how-it-works" },
    lang === "hi" ? { label: "View in English", href: "/" } : { label: "हिंदी में देखें", href: "/hi" },
    { label: "Photoshoots by jewellery type", href: "/ai-jewellery-photoshoot" },
    { label: "Custom / bulk orders", href: "/custom-order" },
  ];
  // Unpublished links (null) are hidden until the pages exist.
  const company: FooterLink[] = [
    { label: "Contact", href: site.links.contact },
    { label: "Privacy Policy", href: site.links.privacy },
    { label: "Refund Policy", href: site.links.refund },
    { label: "Terms of Service", href: site.links.terms },
  ].filter((l) => l.href);

  const columns = [
    { title: "Product", links: product },
    { title: "Get started", links: start },
    ...(company.length ? [{ title: "Company", links: company }] : []),
  ];

  return (
    <footer className="on-dark border-t border-ivory/10 bg-obsidian text-ivory">
      <Container className="grid gap-14 py-16 sm:py-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Wordmark tone="light" className="text-[2rem]" />
          <p className="mt-5 max-w-sm leading-relaxed text-taupe">
            {site.tagline} Premium, jewellery-focused product imagery for jewellery brands and independent
            sellers.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow text-champagne">{col.title}</h2>
              <ul className="mt-5 space-y-1">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <NextLink
                      href={link.href!}
                      // The other language's page has its own large fonts; load them only on click.
                      prefetch={link.href === "/hi" || (lang === "hi" && link.href === "/") ? false : undefined}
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
        <p>
          © {site.copyrightYear} {site.name}. All rights reserved.
        </p>
        <a href={`mailto:${site.email}`} className="transition-colors hover:text-ivory">
          {site.email}
        </a>
      </Container>
    </footer>
  );
}
