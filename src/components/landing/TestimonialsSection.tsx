import Image from "next/image";
import { testimonials, type Testimonial } from "@/content/landing";
import { site } from "@/content/site";
import { localizedHref, type Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { Container, CtaLink, Reveal, SectionHeading } from "./primitives";

function QuoteMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`font-display leading-none text-champagne select-none ${className}`}>
      &ldquo;
    </span>
  );
}

/** Editorial quote layout. Used only once real, permissioned testimonials exist. */
function TestimonialList({ items }: { items: Testimonial[] }) {
  return (
    <Reveal stagger={0.12} className="mt-16 grid gap-12 md:grid-cols-2 lg:gap-16">
      {items.map((t) => (
        <figure key={`${t.name}-${t.brand}`} className="border-t border-obsidian/15 pt-8">
          <QuoteMark className="text-6xl" />
          <blockquote className="-mt-4 font-display text-[1.6rem] leading-snug font-medium text-pretty italic sm:text-[1.9rem]">
            {t.quote}
          </blockquote>
          <figcaption className="mt-8 flex items-center gap-4">
            {t.photo ? (
              <Image
                src={t.photo.src}
                alt={t.photo.alt}
                placeholder="blur"
                sizes="56px"
                className="size-14 rounded-full object-cover"
              />
            ) : null}
            <span>
              <span className="block font-medium">{t.name}</span>
              <span className="block text-sm text-ink-muted">
                {t.role}, {t.brand}
              </span>
            </span>
          </figcaption>
        </figure>
      ))}
    </Reveal>
  );
}

/** Shown while there are no genuine testimonials yet. */
function EarlyAccessInvitation({ locale }: { locale: Locale }) {
  const t = homeText[locale].testimonials;
  return (
    <Reveal distance={32} className="relative mt-16 border border-obsidian/12 bg-ivory p-8 sm:p-12 lg:p-16">
      <span aria-hidden className="absolute inset-3 border border-champagne/30 sm:inset-4" />
      <div className="relative grid gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <QuoteMark className="text-7xl sm:text-8xl" />
          <p className="eyebrow -mt-6 text-champagne-deep sm:-mt-8">{t.earlyAccess}</p>
          <p className="mt-4 font-display text-[2rem] leading-tight font-medium text-balance sm:text-[2.6rem]">
            {t.inviteTitle}
          </p>
          <p className="mt-5 max-w-xl leading-relaxed text-ink-muted">
            {t.inviteBody}
          </p>
        </div>
        <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
          <CtaLink href={site.links.create} className="w-full sm:w-auto">
            {t.start}
          </CtaLink>
          {site.links.contact ? (
            <CtaLink href={localizedHref(site.links.contact, locale)} tone="outline-dark" className="w-full sm:w-auto">
              {t.talk}
            </CtaLink>
          ) : null}
        </div>
      </div>
    </Reveal>
  );
}

export function TestimonialsSection({ locale }: { locale: Locale }) {
  const t = homeText[locale].testimonials;
  return (
    <section aria-labelledby="stories-heading" className="bg-cream py-24 sm:py-32 lg:py-40">
      <Container>
        <SectionHeading
          id="stories-heading"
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
        {testimonials.length > 0 ? <TestimonialList items={testimonials} /> : <EarlyAccessInvitation locale={locale} />}
      </Container>
    </section>
  );
}
