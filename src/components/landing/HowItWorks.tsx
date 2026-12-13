import Image from "next/image";
import NextLink from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { localizedPair, STEPS_PAIR } from "@/content/landing";
import type { ShowcasePair } from "@/content/media";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { localizedHref, type Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { homeText } from "@/i18n/messages/home";
import { STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { ProductDemo } from "./ProductDemo";
import { Container, Reveal, SectionHeading } from "./primitives";

/** The style picked in the example (matches the "after" photo shown in step 3). */
const EXAMPLE_STYLE: StyleId = "bridal_heritage";

const TILE_SIZES = "(min-width: 1024px) 26vw, (min-width: 768px) 30vw, 92vw";

type VisualProps = { locale: Locale; example: ShowcasePair };

/** Step 1 — the ordinary phone photo that gets uploaded. */
function UploadVisual({ locale, example: stepsExample }: VisualProps) {
  return (
    <div className="relative h-full overflow-hidden bg-cream">
      <Image
        src={stepsExample.before.src}
        alt={stepsExample.before.alt}
        placeholder="blur"
        sizes={TILE_SIZES}
        className="h-full w-full object-cover"
      />
      <span className="absolute top-3 left-3 bg-obsidian/75 px-2 py-1 text-[0.625rem] font-semibold tracking-[0.18em] text-ivory uppercase backdrop-blur-sm">
        {homeText[locale].how.yourPhonePhoto}
      </span>
    </div>
  );
}

/** Step 2 — the six real style cards from /create, with the example's choice marked. */
function StyleVisual({ locale }: VisualProps) {
  const styles = commonText[locale].styles;
  return (
    <div className="grid h-full grid-cols-3 grid-rows-2 gap-1.5 bg-cream p-1.5" aria-label={homeText[locale].how.sixStyles}>
      {STYLE_IDS.map((id) => {
        const chosen = id === EXAMPLE_STYLE;
        return (
          <figure key={id} className={`relative overflow-hidden ${chosen ? "ring-2 ring-champagne ring-offset-2 ring-offset-cream" : ""}`}>
            <Image
              src={STYLE_PREVIEWS[id].image}
              alt=""
              placeholder="blur"
              sizes="(min-width: 1024px) 9vw, (min-width: 768px) 10vw, 30vw"
              className={`h-full w-full object-cover ${chosen ? "" : "opacity-80 saturate-[0.85]"}`}
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian/85 to-transparent px-1.5 pt-5 pb-1 text-[0.5625rem] leading-tight font-medium text-ivory sm:text-[0.625rem]">
              {styles[id].name}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

/** Step 3 — the finished photograph, ready to download. */
function ResultVisual({ locale, example: stepsExample }: VisualProps) {
  const t = homeText[locale];
  return (
    <div className="relative h-full overflow-hidden bg-cream">
      <Image
        src={stepsExample.after.src}
        alt={stepsExample.after.alt}
        placeholder="blur"
        sizes={TILE_SIZES}
        className="h-full w-full object-cover object-[50%_35%]"
      />
      <span className="absolute top-3 left-3 bg-champagne px-2 py-1 text-[0.625rem] font-semibold tracking-[0.18em] text-obsidian uppercase">
        {t.how.yourPhotoshoot}
      </span>
      <span
        aria-hidden
        className="absolute right-3 bottom-3 flex items-center gap-1.5 bg-ivory px-3 py-2 text-xs font-medium text-obsidian shadow-sm"
      >
        <Download className="size-3.5" strokeWidth={1.75} />
        {t.labels.download}
      </span>
    </div>
  );
}

const VISUALS = [UploadVisual, StyleVisual, ResultVisual];

export function HowItWorks({ locale }: { locale: Locale }) {
  const t = homeText[locale].how;
  const example = localizedPair(STEPS_PAIR, locale);
  return (
    <section
      id="how-it-works"
      tabIndex={-1}
      aria-labelledby="how-heading"
      className="bg-ivory py-24 outline-none sm:py-32 lg:py-40"
    >
      <Container>
        <SectionHeading
          id="how-heading"
          eyebrow={t.eyebrow}
          title={
            <>
              {t.title.a}
              <em className="text-champagne-deep">{t.title.em}</em>
              {t.title.b}
            </>
          }
          description={t.description}
        />

        <Reveal
          stagger={0.16}
          distance={32}
          className="mt-16 grid gap-y-16 sm:mt-20 md:grid-cols-3 md:gap-x-8 lg:gap-x-12"
        >
          {t.steps.map((step, index) => {
            const Visual = VISUALS[index];
            const number = String(index + 1).padStart(2, "0");
            return (
              <article key={number} className="relative">
                {Visual ? (
                  <div className="aspect-[4/5] border border-obsidian/10">
                    <Visual locale={locale} example={example} />
                  </div>
                ) : null}
                <div className="relative mt-8 border-t border-obsidian/15 pt-6">
                  <span aria-hidden className="absolute -top-px left-0 h-px w-16 bg-champagne" />
                  <p aria-hidden className="font-display text-[3rem] leading-none font-normal text-champagne italic">
                    {number}
                  </p>
                  <h3 className="mt-4 font-display text-[1.75rem] leading-tight font-medium">
                    <span className="sr-only">{t.stepPrefix(number)}</span>
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-sm text-[0.975rem] leading-relaxed text-ink-muted">{step.body}</p>
                </div>
              </article>
            );
          })}
        </Reveal>

        <div className="mt-24 grid items-center gap-12 border-t border-obsidian/12 pt-20 sm:mt-28 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="eyebrow text-champagne-deep">{t.demoEyebrow}</p>
            <h3 className="mt-4 font-display text-[2.25rem] leading-tight font-medium sm:text-[2.6rem]">
              {t.demoTitle}
            </h3>
            <p className="mt-4 leading-relaxed text-ink-muted">
              {t.demoBody}
            </p>
            <NextLink
              href={localizedHref("/how-it-works", locale)}
              className="group mt-7 inline-flex items-center gap-2 text-sm font-medium underline decoration-champagne underline-offset-4"
            >
              {t.guide}
              <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
            </NextLink>
          </div>
          <ProductDemo className="lg:col-span-8" />
        </div>
      </Container>
    </section>
  );
}
