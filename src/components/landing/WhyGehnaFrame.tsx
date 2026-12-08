import Image from "next/image";
import { differentiators, planExcerpt } from "@/content/landing";
import { Container, OutputCaption, Reveal, SectionHeading } from "./primitives";

export function WhyGehnaFrame() {
  return (
    <section
      aria-labelledby="why-heading"
      className="on-dark relative isolate overflow-hidden bg-obsidian py-24 text-ivory sm:py-32 lg:py-40"
    >
      <Container>
        <SectionHeading
          id="why-heading"
          tone="dark"
          eyebrow="Why GehnaFrame"
          title={
            <>
              Designed for jewellery. <em className="text-champagne">Not generic products.</em>
            </>
          }
          description="Before anything is generated, GehnaFrame studies your piece and writes a photography plan for it — the way a jewellery photographer would."
        />

        <div className="mt-16 grid gap-14 sm:mt-20 lg:grid-cols-12 lg:gap-12">
          {/* Real plan excerpt beside the image it produced */}
          <Reveal distance={40} duration={1.3} className="lg:col-span-5">
            <figure>
              <div className="relative">
                <div className="relative aspect-[4/5] overflow-hidden bg-obsidian-soft">
                  <Image
                    src={planExcerpt.image.src}
                    alt={planExcerpt.image.alt}
                    placeholder="blur"
                    sizes="(min-width: 1024px) 34vw, 92vw"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="relative -mt-24 mr-0 ml-6 border border-champagne/35 bg-obsidian/95 p-6 backdrop-blur-sm sm:ml-14 sm:p-7 lg:-mr-10">
                  <p className="eyebrow text-champagne">The AI&apos;s photography plan</p>
                  <dl className="mt-5 divide-y divide-ivory/10">
                    {planExcerpt.rows.map((row) => (
                      <div key={row.label} className="grid grid-cols-[6.5rem_1fr] gap-3 py-2.5 text-sm">
                        <dt className="text-taupe/80">{row.label}</dt>
                        <dd className="text-ivory">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <figcaption className="mt-6">
                <OutputCaption tone="dark">Excerpt from a real GehnaFrame run, with the resulting image</OutputCaption>
              </figcaption>
            </figure>
          </Reveal>

          <Reveal
            stagger={0.08}
            distance={24}
            className="grid content-start gap-x-10 sm:grid-cols-2 lg:col-span-6 lg:col-start-7"
          >
            {differentiators.map((item) => {
              const Icon = item.icon;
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
