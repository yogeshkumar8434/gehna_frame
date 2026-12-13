import Image from "next/image";
import { Gem } from "lucide-react";
import { gallery, type GalleryItem } from "@/content/landing";
import type { Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { Container, OutputCaption, Reveal, SectionHeading } from "./primitives";

type GalleryText = (typeof homeText)[Locale]["gallery"];

function GalleryTile({ item, t }: { item: GalleryItem; t: GalleryText }) {
  if (item.kind === "placeholder") {
    return (
      <figure
        className={`relative flex aspect-[16/10] flex-col items-center justify-center gap-4 border border-obsidian/10 bg-cream p-8 text-center sm:aspect-[4/5]`}
      >
        <span aria-hidden className="absolute inset-3 border border-champagne/40" />
        <Gem aria-hidden className="size-6 text-champagne-deep" strokeWidth={1} />
        <figcaption>
          <p className="font-display text-[1.7rem] leading-tight font-medium">{item.type}</p>
          <p className="mt-2 text-sm text-ink-muted">{item.note}</p>
          <p className="eyebrow mt-5 text-champagne-deep">{t.comingSoon}</p>
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className="group relative aspect-[4/5] overflow-hidden bg-cream">
      <Image
        src={item.image.src}
        alt={item.image.alt}
        placeholder="blur"
        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
        className="h-full w-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-luxe)] group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      {/* Caption: always visible on touch; revealed on hover where hover exists. */}
      <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-obsidian/80 via-obsidian/35 to-transparent p-5 pt-16 text-ivory transition-all duration-700 ease-[var(--ease-luxe)] [@media(hover:hover)]:translate-y-3 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100">
        <span>
          <span className="block font-display text-[1.6rem] leading-tight font-medium">{item.type}</span>
          <span className="mt-1 block text-[0.6875rem] tracking-[0.16em] text-taupe uppercase">{item.style}</span>
        </span>
        <span className="hidden text-[0.625rem] tracking-[0.16em] text-ivory/70 uppercase sm:block">
          {t.output}
        </span>
      </figcaption>
    </figure>
  );
}

export function GallerySection({ locale }: { locale: Locale }) {
  const t = homeText[locale].gallery;
  return (
    <section
      id="gallery"
      tabIndex={-1}
      aria-labelledby="gallery-heading"
      className="bg-ivory pb-24 outline-none sm:pb-32 lg:pb-40"
    >
      <Container>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            id="gallery-heading"
            eyebrow={t.eyebrow}
            title={
              <>
                {t.title.a}
                <em className="text-champagne-deep">{t.title.em}</em>
                {t.title.b}
              </>
            }
          />
          <Reveal className="max-w-sm lg:pb-3">
            <OutputCaption>{t.caption}</OutputCaption>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{t.body}</p>
          </Reveal>
        </div>

        <Reveal
          stagger={0.1}
          distance={36}
          className="mt-14 grid grid-cols-1 gap-5 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 lg:pb-20 lg:[&>*:nth-child(3n+2)]:translate-y-20"
        >
          {gallery(locale).map((item) => (
            <GalleryTile key={item.type} item={item} t={t} />
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
