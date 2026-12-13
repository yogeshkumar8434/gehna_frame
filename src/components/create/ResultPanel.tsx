"use client";

import Image from "next/image";
import { buttonVariants } from "@heroui/styles";
import { AlertCircle, Check, Download, Loader2, RotateCcw, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { PHOTOGRAPHY_STYLES, type StyleId } from "@/lib/agent/photography-styles";
import { stylePreviewFor } from "@/content/style-previews";
import { PHOTO_FORMATS, type JewelleryCategoryId, type PhotoFormatId } from "@/lib/agent/photo-options";
import { AGENT_STEPS, type AgentStep, type QualityStatus } from "./generate-client";
import { trackAttrs } from "@/lib/posthog/events";
import { useLocale } from "@/i18n/LocaleProvider";
import { commonText } from "@/i18n/messages/common";
import { createText } from "@/i18n/messages/create";

export type Result = {
  image: string;
  downloadUrl: string;
  downloadName: string;
  jewelleryType?: string;
  style: StyleId;
  /** Output size the photo was made in. */
  format: PhotoFormatId;
  /** Jewellery type chosen in the studio (names the piece in Hindi; the AI's jewelleryType is English). */
  category: JewelleryCategoryId | null;
};

type Props = {
  style: StyleId;
  previewUrl: string | null;
  busy: boolean;
  step: AgentStep | null;
  retrying: boolean;
  result: Result | null;
  quality: QualityStatus | null;
  error: string | null;
  /** The failure was about the photo itself (wrong type, unreadable, not jewellery…). */
  uploadProblem?: boolean;
  onRetry: () => void;
  onUploadDifferent: () => void;
  onTryAnotherStyle: () => void;
  onStartOver: () => void;
};

export function ResultPanel(props: Props) {
  const { style, previewUrl, busy, result, error } = props;
  const locale = useLocale();
  const t = createText[locale].result;

  if (result) return <Done {...props} result={result} />;
  if (busy) return <Working {...props} />;

  const preview = stylePreviewFor(null, style, locale);
  return (
    <figure className="relative overflow-hidden rounded-xs bg-cream">
      <div className="relative aspect-[4/5]">
        <Image
          key={style}
          src={preview.image}
          alt={preview.alt}
          placeholder="blur"
          sizes="(min-width: 1024px) 480px, 100vw"
          className="h-full w-full object-cover"
        />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-obsidian/85 to-transparent" />
        <figcaption className="absolute inset-x-0 bottom-0 p-5 text-ivory">
          <span className="eyebrow text-champagne">{t.exampleLook}</span>
          <span className="mt-1 block font-display text-3xl leading-tight">{commonText[locale].styles[style].name}</span>
          <span className="mt-1 block text-sm text-ivory/80">
            {previewUrl ? t.yourPieceInStyle : t.addPhotoToCreate}
          </span>
        </figcaption>
      </div>
      {error ? (
        <div role="alert" className="flex items-start gap-3 border-t border-obsidian/10 bg-ivory p-4">
          <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-[#9b2c2c]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-obsidian">{t.didntWork}</p>
            <p className="mt-0.5 text-sm text-ink-muted">{error}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <button
              type="button"
              onClick={props.onUploadDifferent}
              className={`${buttonVariants({ size: "sm" })} ${props.uploadProblem ? "cta-dark" : "cta-outline-dark"} gap-1.5`}
            >
              <Upload aria-hidden className="size-3.5" />
              {t.uploadDifferent}
            </button>
            {previewUrl && !props.uploadProblem ? (
              <button type="button" onClick={props.onRetry} className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}>
                {t.tryAgain}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </figure>
  );
}

function Working({ previewUrl, step, retrying, style }: Props) {
  const locale = useLocale();
  const t = createText[locale].result;
  const current = step ? AGENT_STEPS.indexOf(step) : 0;
  return (
    <div className="relative overflow-hidden rounded-xs bg-obsidian text-ivory on-dark">
      <div className="relative aspect-[4/5]">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img data-private-media src={previewUrl} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
        ) : null}
        <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-12">
          <Sparkles aria-hidden className="size-6 text-champagne motion-safe:animate-pulse" />
          <p className="mt-4 font-display text-3xl leading-tight">{t.creatingTitle}</p>
          <p className="mt-1 text-sm text-ivory/70">{t.aboutAMinute(commonText[locale].styles[style].name)}</p>

          <ol className="mt-8 space-y-4" aria-live="polite">
            {AGENT_STEPS.map((id, index) => {
              const done = index < current;
              const active = index === current;
              return (
                <li key={id} className="flex items-center gap-3" aria-current={active ? "step" : undefined}>
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full border ${
                      done
                        ? "border-champagne bg-champagne text-obsidian"
                        : active
                          ? "border-champagne text-champagne"
                          : "border-ivory/25 text-ivory/40"
                    }`}
                  >
                    {done ? (
                      <Check aria-hidden className="size-3.5" strokeWidth={3} />
                    ) : active ? (
                      <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" />
                    ) : (
                      <span className="text-xs">{index + 1}</span>
                    )}
                  </span>
                  <span className={`text-sm ${active ? "text-ivory" : done ? "text-ivory/70" : "text-ivory/40"}`}>
                    {t.steps[id]}
                    <span className="sr-only">{done ? t.stepDone : active ? t.stepActive : ""}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-8 text-xs leading-5 text-ivory/60" role="status">
            {retrying ? t.keepOpenBusy : t.keepOpen}
          </p>
        </div>
      </div>
    </div>
  );
}

function Done({ result, previewUrl, busy, quality, onTryAnotherStyle, onStartOver }: Props & { result: Result }) {
  const locale = useLocale();
  const t = createText[locale].result;
  const style = PHOTOGRAPHY_STYLES[result.style];
  const styleName = commonText[locale].styles[result.style].name;
  // The AI names the piece in English; in Hindi, name it by the chosen jewellery type instead.
  const chosenType = result.category && result.category !== "other" ? commonText[locale].categories[result.category].label : undefined;
  const subject = (locale === "en" ? result.jewelleryType : chosenType ?? result.jewelleryType) ?? t.jewellery;
  return (
    <div className="overflow-hidden rounded-xs bg-white shadow-[var(--surface-shadow)]">
      <figure className="relative bg-cream" style={{ aspectRatio: PHOTO_FORMATS[result.format].aspectRatio.replace(":", " / ") }}>
        {/* Presigned, short-lived storage URL: served as-is rather than through the image optimiser. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-private-media
          src={result.image}
          alt={style.withModel ? t.altWithModel(subject, styleName) : t.altProduct(subject, styleName)}
          className="photo-enter h-full w-full object-cover"
        />
        {previewUrl ? (
          <span className="absolute bottom-3 left-3 block size-16 overflow-hidden rounded-xs border-2 border-ivory bg-cream shadow-md sm:size-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-private-media src={previewUrl} alt={t.originalAlt} className="h-full w-full object-contain" />
          </span>
        ) : null}
        <QualityChip busy={busy} quality={quality} />
      </figure>

      <div className="space-y-3 p-4 sm:p-5">
        <div>
          <p className="font-display text-2xl leading-tight capitalize text-obsidian">{subject}</p>
          <p className="text-sm text-ink-muted">{styleName}</p>
        </div>
        <a
          href={result.downloadUrl}
          download={result.downloadName}
          {...trackAttrs("photo_downloaded", { source: "studio", style: result.style })}
          className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark min-h-12 gap-2 font-medium`}
        >
          <Download aria-hidden className="size-4" />
          {t.download}
        </a>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onTryAnotherStyle}
            disabled={busy}
            className={`${buttonVariants({ size: "md", fullWidth: true })} cta-outline-dark gap-2`}
          >
            <Sparkles aria-hidden className="size-4" />
            {t.anotherStyle}
          </button>
          <button
            type="button"
            onClick={onStartOver}
            disabled={busy}
            className={`${buttonVariants({ size: "md", fullWidth: true })} cta-outline-dark gap-2`}
          >
            <RotateCcw aria-hidden className="size-4" />
            {t.newPhoto}
          </button>
        </div>
      </div>
    </div>
  );
}

function QualityChip({ busy, quality }: { busy: boolean; quality: QualityStatus | null }) {
  const t = createText[useLocale()].result;
  const base = "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm backdrop-blur";
  if (busy) {
    return (
      <span role="status" className={`${base} bg-ivory/90 text-obsidian`}>
        <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" />
        {t.checkingQuality}
      </span>
    );
  }
  if (quality === "passed") {
    return (
      <span role="status" className={`${base} bg-ivory/90 text-[#2f5d3a]`}>
        <ShieldCheck aria-hidden className="size-3.5" />
        {t.qualityChecked}
      </span>
    );
  }
  if (quality === "needs_review") {
    return (
      <span role="status" className={`${base} bg-ivory/90 text-champagne-deep`} title={t.compareHint}>
        <AlertCircle aria-hidden className="size-3.5" />
        {t.pleaseReview}
      </span>
    );
  }
  return null;
}
