import Image from "next/image";
import { differentiatorIcons, localizedPair, PLAN_PAIR } from "@/content/landing";
import type { Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { Container, OutputCaption, Reveal, SectionHeading } from "./primitives";

export function WhyGehnaFrame({ locale }: { locale: Locale }) {
  const t = homeText[locale].why;
  const image = localizedPair(PLAN_PAIR, locale).after;
  return (
    <section
      aria-labelledby="why-heading"
      className="on-dark relative isolate overflow-hidden bg-obsidian py-24 text-ivory sm:py-32 lg:py-40"
    >
      <Container>
        <SectionHeading
          id="why-heading"
          tone="dark"
          eyebrow={t.eyebrow}
          title={
            <>
              {t.title.a}
              <em className="text-champagne">{t.title.em}</em>
              {t.title.b}
            </>
          }
          description={t.description}
        />

        <div className="mt-16 grid gap-14 sm:mt-20 lg:grid-cols-12 lg:gap-12">
          {/* Real plan excerpt beside the image it produced */}
          <Reveal distance={40} duration={1.3} className="lg:col-span-5">
            <figure>
              <div className="relative">
                <div className="relative aspect-[4/5] overflow-hidden bg-obsidian-soft">
                  <Image
                    src={image.src}
                    alt={image.alt}
                    placeholder="blur"
                    sizes="(min-width: 1024px) 34vw, 92vw"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="relative -mt-24 mr-0 ml-6 border border-champagne/35 bg-obsidian/95 p-6 backdrop-blur-sm sm:ml-14 sm:p-7 lg:-mr-10">
                  <p className="eyebrow text-champagne">{t.planTitle}</p>
                  <dl className="mt-5 divide-y divide-ivory/10">
                    {t.planRows.map((row) => (
                      <div key={row.label} className="grid grid-cols-[6.5rem_1fr] gap-3 py-2.5 text-sm">
                        <dt className="text-taupe/80">{row.label}</dt>
                        <dd className="text-ivory">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <figcaption className="mt-6">
                <OutputCaption tone="dark">{t.planCaption}</OutputCaption>
              </figcaption>
            </figure>
          </Reveal>

          <Reveal
            stagger={0.08}
            distance={24}
            className="grid content-start gap-x-10 sm:grid-cols-2 lg:col-span-6 lg:col-start-7"
          >
            {t.items.map((item, i) => {
              const Icon = differentiatorIcons[i] ?? differentiatorIcons[0];
              return (
                <article key={item.title} className="border-t border-ivory/12 py-8">
                  <Icon aria-hidden className="size-6 text-champagne" strokeWidth={1.1} />
                  <h3 className="mt-5 font-display text-[1.55rem] leading-tight font-medium">{item.title}</h3>
                  <p className="mt-3 text-[0.95rem] leading-relaxed text-taupe">{item.body}</p>
                </article>
              );
            })}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
