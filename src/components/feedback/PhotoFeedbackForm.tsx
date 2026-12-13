"use client";

import { buttonVariants } from "@heroui/styles";
import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { feedbackText } from "@/i18n/messages/feedback";
import {
  FEEDBACK_MAX_PHOTOS,
  FEEDBACK_REASONS,
  FEEDBACK_TEXT_MAX,
  parseFeedbackInput,
  type FeedbackReason,
} from "@/lib/feedback/schema";

export type FeedbackPhotoOption = { id: string; label: string };

type Errors = Partial<Record<"photos" | "text" | "form", string>>;

/** The right column of "A photo didn't come out right?": pick photos, reasons, write a note, send. */
export function PhotoFeedbackForm({ photos }: { photos: FeedbackPhotoOption[] }) {
  const locale = useLocale();
  const t = feedbackText[locale];
  const router = useRouter();
  const id = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const [reasons, setReasons] = useState<FeedbackReason[]>([]);
  const [text, setText] = useState("");
  const [limitNote, setLimitNote] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const errorText = (code: string) => (t.errors as Record<string, string>)[code] ?? t.errors.generic;

  function togglePhoto(photoId: string) {
    setSent(false);
    setErrors((e) => ({ ...e, photos: undefined }));
    if (selected.includes(photoId)) {
      setSelected((s) => s.filter((x) => x !== photoId));
      setLimitNote(false);
      return;
    }
    if (selected.length >= FEEDBACK_MAX_PHOTOS) {
      setLimitNote(true);
      return;
    }
    setSelected((s) => [...s, photoId]);
  }

  function toggleReason(reason: FeedbackReason) {
    setSent(false);
    setReasons((r) => (r.includes(reason) ? r.filter((x) => x !== reason) : [...r, reason]));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseFeedbackInput({ photoIds: selected, reasons, text });
    if (!parsed.ok) {
      const field = parsed.code === "text_short" || parsed.code === "text_long" ? "text" : parsed.code === "invalid_reason" ? "form" : "photos";
      setErrors({ [field]: errorText(parsed.code) });
      document.getElementById(field === "text" ? `${id}-text` : `${id}-photos`)?.focus();
      return;
    }
    setPending(true);
    setErrors({});
    let code: string | null = null;
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ ...parsed.value, locale }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { errorCode?: string } | null;
        code = body?.errorCode ?? (response.status === 401 ? "unauthorized" : "generic");
      }
    } catch {
      code = "network";
    }
    setPending(false);
    if (code) {
      setErrors(code === "text_short" || code === "text_long" ? { text: errorText(code) } : { form: errorText(code) });
      return;
    }
    setSent(true);
    setSelected([]);
    setReasons([]);
    setText("");
    setLimitNote(false);
    // Re-render "Your feedback" on the server with the new message.
    router.refresh();
  }

  const chip = "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors";

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      <fieldset aria-describedby={`${id}-photos-help ${id}-count`}>
        <legend className="text-base font-medium text-obsidian">{t.photosLegend}</legend>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
          <p id={`${id}-photos-help`} className="text-ink-muted">
            {t.photosHelp(FEEDBACK_MAX_PHOTOS)}
          </p>
          <p id={`${id}-count`} aria-live="polite" className={`tabular-nums ${selected.length ? "font-medium text-obsidian" : "text-ink-muted"}`}>
            {t.selected(selected.length, FEEDBACK_MAX_PHOTOS)}
          </p>
        </div>
        <ul
          id={`${id}-photos`}
          tabIndex={-1}
          className="mt-4 grid max-h-[26rem] grid-cols-3 gap-2.5 overflow-y-auto p-0.5 focus:outline-none sm:grid-cols-4 sm:gap-3"
        >
          {photos.map((photo) => {
            const checked = selected.includes(photo.id);
            return (
              <li key={photo.id}>
                <label className="group relative block aspect-[4/5] cursor-pointer overflow-hidden bg-cream">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePhoto(photo.id)}
                    aria-label={t.selectPhoto(photo.label)}
                    className="peer sr-only"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element -- private, per-user image served by our API */}
                  <img
                    data-private-media
                    src={`/api/generations/${photo.id}/image?variant=preview`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`h-full w-full object-cover transition-opacity ${checked ? "opacity-100" : "opacity-90 group-hover:opacity-100"}`}
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 border-2 border-transparent peer-checked:border-obsidian peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-champagne-deep"
                  />
                  <span
                    aria-hidden
                    className={`absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full border ${
                      checked ? "border-obsidian bg-obsidian text-ivory" : "border-white/80 bg-white/70 text-transparent"
                    }`}
                  >
                    <Check className="size-3.5" strokeWidth={2.5} />
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <div aria-live="assertive" className="mt-2 min-h-5 text-sm text-[#9b2c2c]">
          {errors.photos ? <p>{errors.photos}</p> : limitNote ? <p>{t.maxReached(FEEDBACK_MAX_PHOTOS)}</p> : null}
        </div>
      </fieldset>

      <fieldset aria-describedby={`${id}-reasons-help`}>
        <legend className="text-base font-medium text-obsidian">{t.reasonsLegend}</legend>
        <p id={`${id}-reasons-help`} className="mt-1 text-sm text-ink-muted">
          {t.reasonsHelp}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {FEEDBACK_REASONS.map((reason) => {
            const on = reasons.includes(reason);
            return (
              <label
                key={reason}
                className={`${chip} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-champagne-deep ${
                  on ? "border-obsidian bg-obsidian text-ivory" : "border-obsidian/15 bg-white text-ink-muted hover:text-obsidian"
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => toggleReason(reason)} className="sr-only" />
                {on ? <Check aria-hidden className="size-3.5" strokeWidth={2.5} /> : null}
                {t.reasons[reason]}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-text`} className="text-base font-medium text-obsidian">
          {t.textLabel}
        </label>
        <p id={`${id}-text-help`} className="mt-1 text-sm text-ink-muted">
          {t.textHelp}
        </p>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setSent(false);
            if (errors.text) setErrors((x) => ({ ...x, text: undefined }));
          }}
          rows={5}
          required
          maxLength={FEEDBACK_TEXT_MAX}
          aria-invalid={!!errors.text}
          aria-describedby={`${id}-text-help ${id}-text-count${errors.text ? ` ${id}-text-error` : ""}`}
          className="mt-3 block w-full rounded-sm border border-obsidian/15 bg-ivory/40 px-3.5 py-3 text-base text-obsidian placeholder:text-ink-muted/70 focus:border-champagne-deep focus:ring-2 focus:ring-champagne/30 focus:outline-none"
        />
        <div className="mt-1.5 flex justify-between gap-3 text-sm">
          <span id={`${id}-text-error`} className="text-[#9b2c2c]" aria-live="assertive">
            {errors.text ?? ""}
          </span>
          <span id={`${id}-text-count`} className="shrink-0 text-ink-muted tabular-nums">
            {t.charCount(text.length, FEEDBACK_TEXT_MAX)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div aria-live="polite">
          {errors.form ? (
            <p role="alert" className="text-sm text-[#9b2c2c]">
              {errors.form}
            </p>
          ) : sent ? (
            <p className="text-sm text-[#2f5d3a]">{t.thanks}</p>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={pending}
          className={`${buttonVariants({ variant: "primary", size: "md" })} cta-dark min-h-11 gap-2 self-start px-6 text-sm font-medium`}
        >
          {pending ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : null}
          {pending ? t.sending : t.send}
        </button>
      </div>
    </form>
  );
}
