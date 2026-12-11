import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container, CtaLink } from "@/components/landing/primitives";
import { findJewelleryPage, JEWELLERY_PAGES } from "@/content/jewellery-pages";
import { site } from "@/content/site";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { PHOTOGRAPHY_STYLES } from "@/lib/agent/photography-styles";
import { loadBillingConfig, pricePerPhoto } from "@/lib/billing/config";
import { trackAttrs } from "@/lib/posthog/events";

export function generateStaticParams() {
  return JEWELLERY_PAGES.map((page) => ({ type: page.slug }));
}

export async function generateMetadata({ params }: PageProps<"/ai-jewellery-photoshoot/[type]">): Promise<Metadata> {
  const page = findJewelleryPage((await params).type);
  if (!page) return {};
  const path = `/ai-jewellery-photoshoot/${page.slug}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: path },
    openGraph: { title: `${page.title} | ${site.name}`, description: page.description, url: `${site.url}${path}` },
  };
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export default async function JewelleryTypePage({ params }: PageProps<"/ai-jewellery-photoshoot/[type]">) {
  const page = findJewelleryPage((await params).type);
  if (!page) notFound();
  const { plans, trial } = loadBillingConfig();
  const lowest = Math.floor(Math.min(...plans.map(pricePerPhoto)));
  const others = JEWELLERY_PAGES.filter((p) => p.slug !== page.slug);
  const url = `${site.url}/ai-jewellery-photoshoot/${page.slug}`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: site.url },
        { "@type": "ListItem", position: 2, name: "AI jewellery photoshoot", item: `${site.url}/ai-jewellery-photoshoot` },
        { "@type": "ListItem", position: 3, name: page.name, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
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
                <NextLink href="/" className="hover:text-obsidian">Home</NextLink>
                {" / "}
                <NextLink href="/ai-jewellery-photoshoot" className="hover:text-obsidian">AI jewellery photoshoot</NextLink>
                {" / "}
                <span aria-current="page">{page.name}</span>
              </nav>
              <h1 className="mt-6 font-display text-display-md leading-[1.05] font-medium">{page.h1}</h1>
              <p className="mt-6 text-[1.05rem] leading-relaxed text-ink-muted">{page.intro}</p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <CtaLink href={site.links.create} size="md" {...trackAttrs("cta_clicked", { cta: "create", location: `type-${page.slug}` })}>
                  Create a {page.name.split(" ")[0].toLowerCase().replace(/s$/, "")} photo
                </CtaLink>
                <NextLink href="/#pricing" className="text-sm font-medium underline decoration-champagne underline-offset-4">
                  From {inr.format(lowest)} per photo
                </NextLink>
              </div>
              {trial.enabled ? (
                <p className="mt-5 text-sm text-ink-muted">
                  New here? Try {trial.credits} photos for {inr.format(trial.priceInr)} with the one-time trial pack.
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-[0.8fr_1.2fr] items-end gap-3 sm:gap-4 lg:col-span-6">
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden border-4 border-white shadow-md">
                  <Image src={page.example.before.src} alt={page.example.before.alt} fill priority placeholder="blur" sizes="(min-width: 1024px) 20vw, 40vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-xs tracking-[0.12em] text-ink-muted uppercase">Before · phone photo</figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden shadow-xl">
                  <Image src={page.example.after.src} alt={page.example.after.alt} fill priority placeholder="blur" sizes="(min-width: 1024px) 30vw, 60vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-xs tracking-[0.12em] text-champagne-deep uppercase">After · {page.example.style}</figcaption>
              </figure>
            </div>
          </Container>
        </section>

        <section aria-labelledby="styles-heading" className="border-t border-obsidian/10 bg-white py-20 sm:py-24">
          <Container>
            <h2 id="styles-heading" className="font-display text-[2.25rem] leading-tight font-medium sm:text-[2.75rem]">
              Best styles for {page.name.toLowerCase()}
            </h2>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {page.styles.map((id) => (
                <li key={id} className="border border-obsidian/10">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={STYLE_PREVIEWS[id].image} alt={STYLE_PREVIEWS[id].alt} fill placeholder="blur" sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-xl font-medium">{PHOTOGRAPHY_STYLES[id].name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{PHOTOGRAPHY_STYLES[id].description}</p>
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
                How to photograph {page.name.toLowerCase()} for the best result
              </h2>
              <ul className="mt-6 space-y-3">
                {page.tips.map((tip) => (
                  <li key={tip} className="flex gap-3 leading-relaxed">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-champagne-deep" strokeWidth={2} />
                    {tip}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm">
                <NextLink href="/how-it-works" className="font-medium underline decoration-champagne underline-offset-4">
                  Read the full step-by-step guide
                </NextLink>
              </p>
            </div>
            <div>
              <h2 className="font-display text-[2.25rem] leading-tight font-medium">Questions</h2>
              <dl className="mt-6 space-y-6">
                {page.faqs.map((f) => (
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
            <h2 id="more-heading" className="eyebrow text-ink-muted">More jewellery types</h2>
            <ul className="mt-5 flex flex-wrap gap-3">
              {others.map((p) => (
                <li key={p.slug}>
                  <NextLink href={`/ai-jewellery-photoshoot/${p.slug}`} className="block border border-obsidian/15 bg-white px-4 py-2 text-sm hover:border-obsidian">
                    {p.name}
                  </NextLink>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      </main>
      <Footer anchorBase="/" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
