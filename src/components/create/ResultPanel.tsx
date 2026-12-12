"use client";

import Image from "next/image";
import { buttonVariants } from "@heroui/styles";
import { AlertCircle, Check, Download, Loader2, RotateCcw, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { PHOTOGRAPHY_STYLES, type StyleId } from "@/lib/agent/photography-styles";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { PHOTO_FORMATS, type PhotoFormatId } from "@/lib/agent/photo-options";
import { AGENT_STEPS, type AgentStep, type QualityStatus } from "./generate-client";
import { trackAttrs } from "@/lib/posthog/events";

const STEP_LABELS: Record<AgentStep, string> = {
  analysing: "Studying your jewellery",
  planning: "Planning the shoot",
  generating: "Taking the photo",
  verifying: "Final quality check",
};

export type Result = {
  image: string;
  downloadUrl: string;
  downloadName: string;
  jewelleryType?: string;
  style: StyleId;
  /** Output size the photo was made in. */
  format: PhotoFormatId;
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

  if (result) return <Done {...props} result={result} />;
  if (busy) return <Working {...props} />;

  const preview = STYLE_PREVIEWS[style];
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
          <span className="eyebrow text-champagne">Example look</span>
          <span className="mt-1 block font-display text-3xl leading-tight">{PHOTOGRAPHY_STYLES[style].name}</span>
          <span className="mt-1 block text-sm text-ivory/80">
            {previewUrl ? "Your piece, shot in this style." : "Add your photo to create your own."}
          </span>
        </figcaption>
      </div>
      {error ? (
        <div role="alert" className="flex items-start gap-3 border-t border-obsidian/10 bg-ivory p-4">
          <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-[#9b2c2c]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-obsidian">That didn&apos;t work</p>
            <p className="mt-0.5 text-sm text-ink-muted">{error}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <button
              type="button"
              onClick={props.onUploadDifferent}
              className={`${buttonVariants({ size: "sm" })} ${props.uploadProblem ? "cta-dark" : "cta-outline-dark"} gap-1.5`}
            >
              <Upload aria-hidden className="size-3.5" />
              Upload a different photo
            </button>
            {previewUrl && !props.uploadProblem ? (
              <button type="button" onClick={props.onRetry} className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}>
                Try again
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </figure>
  );
}

function Working({ previewUrl, step, retrying, style }: Props) {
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
          <p className="mt-4 font-display text-3xl leading-tight">Creating your photo</p>
          <p className="mt-1 text-sm text-ivory/70">{PHOTOGRAPHY_STYLES[style].name} · about a minute</p>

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
                    {STEP_LABELS[id]}
                    <span className="sr-only">{done ? ", done" : active ? ", in progress" : ""}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-8 text-xs leading-5 text-ivory/60" role="status">
            {retrying ? "Lots of people are creating right now, and we're still working on yours. Please keep this page open." : "Please keep this page open."}
          </p>
        </div>
      </div>
    </div>
  );
}

function Done({ result, previewUrl, busy, quality, onTryAnotherStyle, onStartOver }: Props & { result: Result }) {
  const style = PHOTOGRAPHY_STYLES[result.style];
  const subject = result.jewelleryType ?? "jewellery";
  return (
    <div className="overflow-hidden rounded-xs bg-white shadow-[var(--surface-shadow)]">
      <figure className="relative bg-cream" style={{ aspectRatio: PHOTO_FORMATS[result.format].aspectRatio.replace(":", " / ") }}>
        {/* Presigned, short-lived storage URL: served as-is rather than through the image optimiser. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-private-media
          src={result.image}
          alt={style.withModel ? `Model wearing your ${subject}, ${style.name} style` : `Product photo of your ${subject}, ${style.name} style`}
          className="photo-enter h-full w-full object-cover"
        />
        {previewUrl ? (
          <span className="absolute bottom-3 left-3 block size-16 overflow-hidden rounded-xs border-2 border-ivory bg-cream shadow-md sm:size-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-private-media src={previewUrl} alt="Your original photo" className="h-full w-full object-contain" />
          </span>
        ) : null}
        <QualityChip busy={busy} quality={quality} />
      </figure>

      <div className="space-y-3 p-4 sm:p-5">
        <div>
          <p className="font-display text-2xl leading-tight capitalize text-obsidian">{subject}</p>
          <p className="text-sm text-ink-muted">{style.name}</p>
        </div>
        <a
          href={result.downloadUrl}
          download={result.downloadName}
          {...trackAttrs("photo_downloaded", { source: "studio", style: result.style })}
          className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark min-h-12 gap-2 font-medium`}
        >
          <Download aria-hidden className="size-4" />
          Download photo
        </a>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onTryAnotherStyle}
            disabled={busy}
            className={`${buttonVariants({ size: "md", fullWidth: true })} cta-outline-dark gap-2`}
          >
            <Sparkles aria-hidden className="size-4" />
            Another style
          </button>
          <button
            type="button"
            onClick={onStartOver}
            disabled={busy}
            className={`${buttonVariants({ size: "md", fullWidth: true })} cta-outline-dark gap-2`}
          >
            <RotateCcw aria-hidden className="size-4" />
            New photo
          </button>
        </div>
      </div>
    </div>
  );
}

function QualityChip({ busy, quality }: { busy: boolean; quality: QualityStatus | null }) {
  const base = "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm backdrop-blur";
  if (busy) {
    return (
      <span role="status" className={`${base} bg-ivory/90 text-obsidian`}>
        <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" />
        Checking quality
      </span>
    );
  }
  if (quality === "passed") {
    return (
      <span role="status" className={`${base} bg-ivory/90 text-[#2f5d3a]`}>
        <ShieldCheck aria-hidden className="size-3.5" />
        Quality checked
      </span>
    );
  }
  if (quality === "needs_review") {
    return (
      <span role="status" className={`${base} bg-ivory/90 text-champagne-deep`} title="Compare it with your piece before using it.">
        <AlertCircle aria-hidden className="size-3.5" />
        Please review
      </span>
    );
  }
  return null;
}
