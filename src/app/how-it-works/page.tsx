import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { Check, X } from "lucide-react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { ProductDemo } from "@/components/landing/ProductDemo";
import { Container, CtaLink } from "@/components/landing/primitives";
import { showcasePairs, type ShowcasePair } from "@/content/media";
import { site } from "@/content/site";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { PHOTOGRAPHY_STYLES, STYLE_IDS } from "@/lib/agent/photography-styles";
import { loadBillingConfig } from "@/lib/billing/config";

const TITLE = "How to Create AI Jewellery Photos: Step-by-Step Guide";
const DESCRIPTION =
  "Learn how to turn a phone photo of your jewellery into a studio-quality model or product photograph with GehnaFrame: upload, choose a style, let the AI create it, download.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/how-it-works" },
  openGraph: { title: `${TITLE} | ${site.name}`, description: DESCRIPTION, url: `${site.url}/how-it-works` },
};

const STEPS = [
  {
    title: "Upload a photo of your jewellery",
    body: "Take a clear photo with your phone. A counter, your hand or a tray all work. One piece (or one matching set) per photo works best. JPG, PNG and WebP are supported.",
  },
  {
    title: "Choose a photography style",
    body: "Pick one of six art-directed looks, from clean studio product shots to royal Rajasthani palaces and bridal portraits. Each style sets the model, wardrobe, light and background.",
  },
  {
    title: "Let GehnaFrame create the shot",
    body: "The AI studies your piece (its type, metal, stones and size), then plans the pose, framing and lighting around it. It takes about a minute. If a photo can't be created, its credit is returned automatically.",
  },
  {
    title: "Compare and download",
    body: "Your new photograph appears next to your original, so you can check every detail before you download it for your website, marketplace listing, catalogue or social media.",
  },
];

const DO = [
  "Shoot in daylight or bright, even light",
  "Keep the whole piece in frame and in focus",
  "Photograph one piece or one matching set at a time",
  "Show the front of the piece, as a customer would see it",
];
const DONT = [
  "Heavy filters, beauty effects or strong colour edits",
  "Blurry, very dark or heavily cropped photos",
  "Several different pieces mixed in one photo",
  "Screenshots of other people's product photos",
];

const EXAMPLES: ShowcasePair[] = [showcasePairs.choker, showcasePairs.ring, showcasePairs.kada];

const howToJsonLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: TITLE,
  description: DESCRIPTION,
  totalTime: "PT2M",
  tool: [{ "@type": "HowToTool", name: "A smartphone camera" }],
  step: STEPS.map((s, i) => ({
    "@type": "HowToStep",
    position: i + 1,
    name: s.title,
    text: s.body,
    url: `${site.url}/how-it-works#step-${i + 1}`,
  })),
};

export default function HowItWorksPage() {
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
                Guide
              </p>
              <h1 className="mt-6 font-display text-display-md leading-[1.05] font-medium">
                How to create <em className="text-champagne-deep">AI jewellery photos</em> with GehnaFrame
              </h1>
              <p className="mt-6 text-[1.05rem] leading-relaxed text-ink-muted">
                GehnaFrame turns an ordinary phone photo of your jewellery into a studio-quality photograph, on a model or
                as a product shot, in about a minute. No photographer, studio or model booking needed. Here is exactly how it
                works.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <CtaLink href={site.links.create} size="md">
                  Create your first photo
                </CtaLink>
                <NextLink href="/#pricing" className="text-sm font-medium underline decoration-champagne underline-offset-4">
                  See pricing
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
              Four steps, about two minutes
            </h2>
            <ol className="mt-14 grid gap-12 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {STEPS.map((step, i) => (
                <li key={step.title} id={`step-${i + 1}`} className="scroll-mt-28">
                  <StepVisual index={i} />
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
                Tips for the best results
              </h2>
              <p className="mt-4 leading-relaxed text-ink-muted">
                The better GehnaFrame can see your piece, the more faithfully it can photograph it. You don&apos;t need a
                professional camera, just a clear, honest photo.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-8">
              <TipList title="Do" items={DO} good />
              <TipList title="Avoid" items={DONT} />
            </div>
          </Container>
        </section>

        {/* Styles */}
        <section aria-labelledby="styles-heading" className="border-t border-obsidian/10 bg-cream py-20 sm:py-28">
          <Container>
            <h2 id="styles-heading" className="font-display text-[2.5rem] leading-tight font-medium sm:text-5xl">
              The six photography styles
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink-muted">
              Every style is art-directed for jewellery: the model, wardrobe, setting and light are chosen to flatter the
              piece, never to compete with it.
            </p>
            <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {STYLE_IDS.map((id) => {
                const style = PHOTOGRAPHY_STYLES[id];
                return (
                  <li key={id} className="border border-obsidian/10 bg-white">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Image
                        src={STYLE_PREVIEWS[id].image}
                        alt={STYLE_PREVIEWS[id].alt}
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
                        <span className="font-medium text-obsidian">Best for: </span>
                        {style.bestFor}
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
              Before and after
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink-muted">
              Real GehnaFrame results. Each one started as a single, ordinary phone photo.
            </p>
            <ul className="mt-12 grid gap-10 md:grid-cols-3">
              {EXAMPLES.map((pair) => (
                <li key={pair.piece}>
                  <div className="grid grid-cols-2 gap-2">
                    <figure>
                      <div className="relative aspect-[4/5] overflow-hidden">
                        <Image src={pair.before.src} alt={pair.before.alt} fill placeholder="blur" sizes="(min-width: 768px) 15vw, 50vw" className="object-cover" />
                      </div>
                      <figcaption className="mt-2 text-xs tracking-[0.12em] text-ink-muted uppercase">Before</figcaption>
                    </figure>
                    <figure>
                      <div className="relative aspect-[4/5] overflow-hidden">
                        <Image src={pair.after.src} alt={pair.after.alt} fill placeholder="blur" sizes="(min-width: 768px) 15vw, 50vw" className="object-cover" />
                      </div>
                      <figcaption className="mt-2 text-xs tracking-[0.12em] text-champagne-deep uppercase">After</figcaption>
                    </figure>
                  </div>
                  <p className="mt-3 font-display text-xl">{pair.piece}</p>
                  <p className="text-sm text-ink-muted">{pair.style}</p>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* CTA */}
        <section className="on-dark bg-obsidian py-20 text-ivory sm:py-24">
          <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-[2.25rem] leading-tight font-medium sm:text-[2.75rem]">
                Ready to photograph your collection?
              </h2>
              <p className="mt-3 max-w-xl text-taupe">
                Plans start at {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.min(...loadBillingConfig().plans.map((p) => p.priceInr)))} a month. One credit = one finished photograph.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <CtaLink href={site.links.create} tone="light" size="md">
                Start creating
              </CtaLink>
              <CtaLink href="/#pricing" tone="outline-light" size="md">
                View plans
              </CtaLink>
            </div>
          </Container>
        </section>
      </main>
      <Footer anchorBase="/" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}

function TipList({ title, items, good = false }: { title: string; items: string[]; good?: boolean }) {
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
function StepVisual({ index }: { index: number }) {
  const pair = showcasePairs.jhumkaRoyal;
  const frame = "relative aspect-[4/5] overflow-hidden border border-obsidian/10";
  if (index === 0) {
    return (
      <div className={frame}>
        <Image src={pair.before.src} alt="A phone photo of temple jhumka earrings held in a hand" fill placeholder="blur" sizes="(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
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
          {["Reading the jewellery", "Planning the shot", "Lighting the scene"].map((t) => (
            <p key={t} className="flex items-center gap-2">
              <Check aria-hidden className="size-4 text-champagne" /> {t}
            </p>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={frame}>
      <Image src={pair.after.src} alt={pair.after.alt} fill placeholder="blur" sizes="(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
      <span className="absolute top-3 left-3 bg-obsidian/80 px-2 py-1 text-[0.65rem] tracking-[0.12em] text-champagne uppercase">
        {pair.style}
      </span>
    </div>
  );
}
