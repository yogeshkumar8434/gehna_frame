import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense } from "react";
import { Download, ImagePlus } from "lucide-react";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { CtaLink } from "@/components/landing/primitives";
import { PHOTOGRAPHY_STYLES, STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { requireSession } from "@/lib/auth/session";
import { listPhotos, type PhotoSummary } from "@/lib/db/generations";
import { trackAttrs } from "@/lib/posthog/events";

export const metadata: Metadata = {
  title: "My photos",
  robots: { index: false },
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

function isStyle(value: unknown): value is StyleId {
  return typeof value === "string" && (STYLE_IDS as readonly string[]).includes(value);
}

export default function PhotosPage({ searchParams }: PageProps<"/photos">) {
  return (
    <>
      <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
        <div className="mx-auto w-full max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-champagne-deep">Gallery</p>
              <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">My photos</h1>
            </div>
            <CtaLink href="/create" size="md">
              New photoshoot
            </CtaLink>
          </div>
          <div className="mt-10">
            <Suspense fallback={<FormSkeleton rows={3} />}>
              <PhotoGrid searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </main>
    </>
  );
}

async function PhotoGrid({ searchParams }: { searchParams: PageProps<"/photos">["searchParams"] }) {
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
      <nav aria-label="Filter by style" className="-mx-5 overflow-x-auto px-5">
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
                  {id ? PHOTOGRAPHY_STYLES[id].name : "All styles"}
                </NextLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {result === null ? (
        <p className="mt-8 text-sm text-ink-muted">Your photos couldn&apos;t be loaded. Please refresh to try again.</p>
      ) : result.photos.length === 0 ? (
        <div className="mt-8 flex flex-col items-center border border-dashed border-obsidian/20 bg-white px-6 py-16 text-center">
          <ImagePlus aria-hidden className="size-8 text-champagne-deep" strokeWidth={1.25} />
          <p className="mt-4 font-display text-2xl">{style || before ? "No photos here" : "No photos yet"}</p>
          <p className="mt-2 max-w-sm text-sm text-ink-muted">
            {style || before
              ? "Try another style, or see all your photos."
              : "Every photo you create in the studio is saved here, ready to download again."}
          </p>
          <CtaLink href={style || before ? "/photos" : "/create"} size="md" className="mt-6">
            {style || before ? "See all photos" : "Create your first photo"}
          </CtaLink>
        </div>
      ) : (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {result.photos.map((photo) => (
              <PhotoCard key={photo.id} photo={photo} />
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
                Show older photos
              </CtaLink>
            </div>
          ) : null}
        </>
      )}
    </>
  );
}

function PhotoCard({ photo }: { photo: PhotoSummary }) {
  const label = photo.jewelleryType ?? "Jewellery";
  const styleName = isStyle(photo.style) ? PHOTOGRAPHY_STYLES[photo.style].name : null;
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
          src={`/api/generations/${photo.id}/image`}
          alt={`${label}${styleName ? `, ${styleName} style` : ""}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="sr-only"> (opens full size in a new tab)</span>
      </a>
      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium capitalize">{label}</p>
          <p className="truncate text-xs text-ink-muted">
            {styleName ? `${styleName} · ` : ""}
            <time dateTime={photo.createdAt.toISOString()}>{dateFormat.format(photo.createdAt)}</time>
          </p>
        </div>
        <a
          href={`/api/generations/${photo.id}/image?download=1`}
          {...trackAttrs("photo_downloaded", { source: "gallery", style: photo.style ?? undefined })}
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-obsidian/15 text-obsidian transition-colors hover:bg-obsidian hover:text-ivory"
        >
          <Download aria-hidden className="size-4" strokeWidth={1.5} />
          <span className="sr-only">Download {label}</span>
        </a>
      </div>
    </li>
  );
}
