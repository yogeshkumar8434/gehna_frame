import "server-only";
import type { Locale } from "@/i18n/config";
import { appText, jewelleryLabel } from "@/i18n/messages/app";
import { commonText } from "@/i18n/messages/common";
import { feedbackText } from "@/i18n/messages/feedback";
import { STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { requireSession } from "@/lib/auth/session";
import { listPhotos } from "@/lib/db/generations";
import { listMyFeedback, type MyFeedback } from "@/lib/feedback/store";
import { logger } from "@/lib/logger";
import { PhotoFeedbackForm, type FeedbackPhotoOption } from "./PhotoFeedbackForm";

/** How many recent photos can be picked from. */
const PICKABLE_PHOTOS = 30;

const dateFormat: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }),
  hi: new Intl.DateTimeFormat("hi-IN", { dateStyle: "medium" }),
};

const isStyle = (value: unknown): value is StyleId => typeof value === "string" && (STYLE_IDS as readonly string[]).includes(value);

/**
 * "A photo didn't come out right?" on My photos. Reads the session itself, so
 * render it inside a Suspense boundary. Hidden until the user has a photo.
 */
export async function PhotoFeedbackSection({ locale }: { locale: Locale }) {
  const t = feedbackText[locale];
  const { user } = await requireSession("/photos");
  const [photos, history] = await Promise.all([
    listPhotos(user.id, { limit: PICKABLE_PHOTOS }).catch((error: unknown) => {
      logger.error("photos/feedback", "could not load photos", error);
      return null;
    }),
    listMyFeedback(user.id).catch((error: unknown) => {
      logger.error("photos/feedback", "could not load feedback", error);
      return null;
    }),
  ]);
  if (!photos || photos.photos.length === 0) return null;

  const options: FeedbackPhotoOption[] = photos.photos.map((p) => {
    const label = jewelleryLabel(p.jewelleryType, locale);
    const style = isStyle(p.style) ? commonText[locale].styles[p.style].name : null;
    const when = dateFormat[locale].format(p.createdAt);
    return { id: p.id, label: style ? `${appText[locale].photo.altWithStyle(label, style)}, ${when}` : `${label}, ${when}` };
  });

  return (
    <section
      id="feedback"
      aria-labelledby="feedback-heading"
      className="mt-16 grid scroll-mt-24 gap-10 border border-obsidian/10 bg-white p-6 sm:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14"
    >
      <div>
        <p className="eyebrow text-champagne-deep">{t.eyebrow}</p>
        <h2 id="feedback-heading" className="mt-4 font-display text-[2rem] leading-[1.1] font-medium sm:text-[2.25rem]">
          {t.title}
        </h2>
        <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-muted">{t.intro}</p>

        <div className="mt-10 border-t border-obsidian/10 pt-6">
          <h3 className="eyebrow text-ink-muted">{t.historyHeading}</h3>
          {history === null ? (
            <p className="mt-3 text-sm text-ink-muted">{t.historyLoadFailed}</p>
          ) : history.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">{t.historyEmpty}</p>
          ) : (
            <ul className="mt-4 flex flex-col divide-y divide-obsidian/10">
              {history.map((item) => (
                <HistoryItem key={item.id} item={item} locale={locale} />
              ))}
            </ul>
          )}
        </div>
      </div>

      <PhotoFeedbackForm photos={options} />
    </section>
  );
}

function HistoryItem({ item, locale }: { item: MyFeedback; locale: Locale }) {
  const t = feedbackText[locale];
  return (
    <li className="py-4 first:pt-0">
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
        <time dateTime={item.createdAt.toISOString()}>{dateFormat[locale].format(item.createdAt)}</time>
        <span aria-hidden>·</span>
        <span>{t.photoCount(item.photoIds.length)}</span>
        <span aria-hidden>·</span>
        <span className={item.reviewed ? "text-[#2f5d3a]" : undefined}>{item.reviewed ? t.seen : t.sent}</span>
      </p>
      {item.reasons.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t.reasonsLegend}>
          {item.reasons.map((r) => (
            <li key={r} className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-obsidian">
              {t.reasons[r]}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-2 line-clamp-3 text-sm break-words whitespace-pre-line text-obsidian">{item.text}</p>
      <div className="mt-2 flex gap-1.5" aria-hidden>
        {item.photoIds.map((pid) => (
          // eslint-disable-next-line @next/next/no-img-element -- private, per-user image served by our API
          <img key={pid} data-private-media src={`/api/generations/${pid}/image?variant=preview`} alt="" loading="lazy" decoding="async" className="size-10 bg-cream object-cover" />
        ))}
      </div>
    </li>
  );
}
