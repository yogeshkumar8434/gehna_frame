import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense } from "react";
import { Download, ImagePlus } from "lucide-react";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { PhotoFeedbackSection } from "@/components/feedback/PhotoFeedbackSection";
import { CtaLink } from "@/components/landing/primitives";
import type { Locale } from "@/i18n/config";
import { appText, jewelleryLabel } from "@/i18n/messages/app";
import { commonText } from "@/i18n/messages/common";
import { getPreferredLocale } from "@/i18n/server";
import { STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { requireSession } from "@/lib/auth/session";
import { listPhotos, type PhotoSummary } from "@/lib/db/generations";
import { trackAttrs } from "@/lib/posthog/events";

export const metadata: Metadata = {
  title: "My photos",
  robots: { index: false },
};

// hi-IN keeps Latin digits ("13 दिस॰ 2026").
const dateFormat: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }),
  hi: new Intl.DateTimeFormat("hi-IN", { dateStyle: "medium" }),
};

function isStyle(value: unknown): value is StyleId {
  return typeof value === "string" && (STYLE_IDS as readonly string[]).includes(value);
}

export default function PhotosPage({ searchParams }: PageProps<"/photos">) {
  return (
    <>
      <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
        <div className="mx-auto w-full max-w-6xl">
          <Suspense fallback={<FormSkeleton rows={3} />}>
            <PhotosContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

/** Reads the saved language (a cookie), so the heading renders per request too. */
async function PhotosContent({ searchParams }: { searchParams: PageProps<"/photos">["searchParams"] }) {
  const locale = await getPreferredLocale();
  const t = appText[locale];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-champagne-deep">{t.photos.eyebrow}</p>
          <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">{t.photos.title}</h1>
        </div>
        <CtaLink href="/create" size="md">
          {t.photo.newPhotoshoot}
        </CtaLink>
      </div>
      <div className="mt-10">
        <Suspense fallback={<FormSkeleton rows={3} />}>
          <PhotoGrid searchParams={searchParams} locale={locale} />
        </Suspense>
      </div>
      {/* "A photo didn't come out right?": feedback that helps improve the AI (streams in after the gallery). */}
      <Suspense fallback={null}>
        <PhotoFeedbackSection locale={locale} />
      </Suspense>
    </>
  );
}

async function PhotoGrid({ searchParams, locale }: { searchParams: PageProps<"/photos">["searchParams"]; locale: Locale }) {
  const t = appText[locale];
  const { user } = await requireSession("/photos");
  const params = await searchParams;
  const style = isStyle(params.style) ? params.style : undefined;
  const beforeRaw = typeof params.before === "string" ? new Date(params.before) : undefined;
  const before = beforeRaw && !Number.isNaN(beforeRaw.getTime()) ? beforeRaw : undefined;

  const result = await listPhotos(user.id, { style, before }).catch(() => null);
  const href = (next: { style?: string; before?: string }) => {
    const q = new URLSearchParams();
    if (next.style) q.set("style", next.style);
    if (next.before) q.set("before", next.before);
    const s = q.toString();
    return s ? `/photos?${s}` : "/photos";
  };

  return (
    <>
      <nav aria-label={t.photos.filterLabel} className="-mx-5 overflow-x-auto px-5">
        <ul className="flex min-w-max gap-2">
          {[undefined, ...STYLE_IDS].map((id) => {
            const active = id === style;
            return (
              <li key={id ?? "all"}>
                <NextLink
                  href={href({ style: id })}
                  aria-current={active ? "page" : undefined}
                  {...trackAttrs("photos_filtered", { style: id ?? "all" })}
                  className={`block rounded-full border px-4 py-1.5 text-sm transition-colors ${
                    active ? "border-obsidian bg-obsidian text-ivory" : "border-obsidian/15 bg-white text-ink-muted hover:text-obsidian"
                  }`}
                >
                  {id ? commonText[locale].styles[id].name : t.photos.allStyles}
                </NextLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {result === null ? (
        <p className="mt-8 text-sm text-ink-muted">{t.photo.loadFailed}</p>
      ) : result.photos.length === 0 ? (
        <div className="mt-8 flex flex-col items-center border border-dashed border-obsidian/20 bg-white px-6 py-16 text-center">
          <ImagePlus aria-hidden className="size-8 text-champagne-deep" strokeWidth={1.25} />
          <p className="mt-4 font-display text-2xl">{style || before ? t.photos.noneHere : t.photos.noneYet}</p>
          <p className="mt-2 max-w-sm text-sm text-ink-muted">
            {style || before ? t.photos.tryAnother : t.photos.savedHere}
          </p>
          <CtaLink href={style || before ? "/photos" : "/create"} size="md" className="mt-6">
            {style || before ? t.photo.seeAllPhotos : t.photos.createFirst}
          </CtaLink>
        </div>
      ) : (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {result.photos.map((photo) => (
              <PhotoCard key={photo.id} photo={photo} locale={locale} />
            ))}
          </ul>
          {result.hasMore ? (
            <div className="mt-10 text-center">
              <CtaLink
                href={href({ style, before: result.photos[result.photos.length - 1].createdAt.toISOString() })}
                tone="outline-dark"
                size="md"
                {...trackAttrs("photos_load_more", {})}
              >
                {t.photos.showOlder}
              </CtaLink>
            </div>
          ) : null}
        </>
      )}
    </>
  );
}

function PhotoCard({ photo, locale }: { photo: PhotoSummary; locale: Locale }) {
  const t = appText[locale].photo;
  const label = jewelleryLabel(photo.jewelleryType, locale);
  const styleName = isStyle(photo.style) ? commonText[locale].styles[photo.style].name : null;
  return (
    <li className="group border border-obsidian/10 bg-white">
      <a
        href={`/api/generations/${photo.id}/image`}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block aspect-[4/5] overflow-hidden bg-cream"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- private, per-user image served by our API */}
        <img data-private-media
          src={`/api/generations/${photo.id}/image?variant=preview`}
          alt={styleName ? t.altWithStyle(label, styleName) : label}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="sr-only">{t.opensFullSize}</span>
      </a>
      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium capitalize">{label}</p>
          <p className="truncate text-xs text-ink-muted">
            {styleName ? `${styleName} · ` : ""}
            <time dateTime={photo.createdAt.toISOString()}>{dateFormat[locale].format(photo.createdAt)}</time>
          </p>
        </div>
        <a
          href={`/api/generations/${photo.id}/image?download=1`}
          {...trackAttrs("photo_downloaded", { source: "gallery", style: photo.style ?? undefined })}
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-obsidian/15 text-obsidian transition-colors hover:bg-obsidian hover:text-ivory"
        >
          <Download aria-hidden className="size-4" strokeWidth={1.5} />
          <span className="sr-only">{t.download(label)}</span>
        </a>
      </div>
    </li>
  );
}
