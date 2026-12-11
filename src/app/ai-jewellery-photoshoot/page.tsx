import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container, CtaLink } from "@/components/landing/primitives";
import { JEWELLERY_PAGES } from "@/content/jewellery-pages";
import { site } from "@/content/site";

const TITLE = "AI Jewellery Photoshoot for Every Type of Jewellery";
const DESCRIPTION =
  "AI jewellery photoshoots for necklaces, earrings, rings, bangles, pendants and bridal jewellery. Upload one phone photo and get a studio-quality model or product photo.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/ai-jewellery-photoshoot" },
  openGraph: { title: `${TITLE} | ${site.name}`, description: DESCRIPTION, url: `${site.url}/ai-jewellery-photoshoot` },
};

export default function JewelleryTypesIndex() {
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36">
        <Container>
          <p className="eyebrow text-champagne-deep">AI jewellery photoshoot</p>
          <h1 className="mt-5 max-w-3xl font-display text-display-md leading-[1.05] font-medium">
            A photoshoot for every piece in your collection
          </h1>
          <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-ink-muted">
            Choose your jewellery type to see real before-and-after examples, the styles that suit it best, and tips for taking
            the phone photo.
          </p>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {JEWELLERY_PAGES.map((page) => (
              <li key={page.slug}>
                <NextLink href={`/ai-jewellery-photoshoot/${page.slug}`} className="group block border border-obsidian/10 bg-white">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={page.example.after.src} alt={page.example.after.alt} fill placeholder="blur" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </div>
                  <div className="flex items-center justify-between p-5">
                    <h2 className="font-display text-2xl font-medium">{page.name}</h2>
                    <ArrowRight aria-hidden className="size-5 text-champagne-deep transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
                  </div>
                </NextLink>
              </li>
            ))}
          </ul>
          <div className="mt-14">
            <CtaLink href={site.links.create} size="md">
              Start your photoshoot
            </CtaLink>
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" />
    </>
  );
}
