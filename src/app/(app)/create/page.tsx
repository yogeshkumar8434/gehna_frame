"use client";

import { captureClientException, track } from "@/lib/analytics";
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { buttonVariants } from "@heroui/styles";
import { AlertCircle, ArrowRight, Check, ChevronLeft, Coins, Loader2 } from "lucide-react";
import { DEFAULT_STYLE_ID, type StyleId } from "@/lib/agent/photography-styles";
import {
  DEFAULT_PHOTO_FORMAT,
  isJewelleryCategoryId,
  JEWELLERY_CATEGORY_IDS,
  PHOTO_FORMAT_IDS,
  PHOTO_FORMATS,
  type JewelleryCategoryId,
  type PhotoFormatId,
} from "@/lib/agent/photo-options";
import { checkUpload, downloadFileName, looksLikeSupportedImage, readEvents, type AgentStep, type QualityStatus } from "@/components/create/generate-client";
import Image from "next/image";
import { stylePreviewFor } from "@/content/style-previews";
import { CategoryImage } from "@/components/create/CategoryImage";
import { JewelleryIcon } from "@/components/create/JewelleryIcon";
import { ResultPanel, type Result } from "@/components/create/ResultPanel";
import { StylePicker } from "@/components/create/StylePicker";
import { UploadDrop } from "@/components/create/UploadDrop";
import { useLocale } from "@/i18n/LocaleProvider";
import { commonText } from "@/i18n/messages/common";
import { createErrorMessage, createText } from "@/i18n/messages/create";

type Stage = 1 | 2 | 3 | 4;

/**
 * A failure to show. `code` is a client check or the server's errorCode and
 * picks the localized text; `message` is the server's own (English) wording.
 */
type StudioError = { code: string; message?: string };

/** Error codes that mean "this photo can't be used": offer a different upload first. */
const UPLOAD_PROBLEM_CODES = new Set([
  "invalid_upload",
  "unsupported_file_type",
  "file_too_large",
  "not_jewellery",
  "unclear_product",
  "wrong_type",
  "empty_file",
  "unreadable_format",
]);

/**
 * Local preview links, one per chosen file. Kept for the life of the page and
 * released only when the photo is replaced: when the browser's Back button
 * restores this page, the photo is still in state and its preview must still work.
 */
const previews = new WeakMap<File, string>();
function previewFor(file: File): string {
  let url = previews.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    previews.set(file, url);
  }
  return url;
}
function releasePreview(file: File | null) {
  const url = file ? previews.get(file) : undefined;
  if (url && file) {
    URL.revokeObjectURL(url);
    previews.delete(file);
  }
}

function stageFromUrl(): Stage | null {
  const step = Number(new URLSearchParams(window.location.search).get("step"));
  return step === 1 || step === 2 || step === 3 || step === 4 ? step : null;
}

export default function CreatePage() {
  const router = useRouter();
  const params = useSearchParams();
  // Language changes arrive via router.refresh(): only the text changes, the studio's state stays.
  const locale = useLocale();
  const t = createText[locale];
  const names = commonText[locale];
  const initialType = params.get("type");
  const [category, setCategory] = useState<JewelleryCategoryId | null>(isJewelleryCategoryId(initialType) ? initialType : null);
  const [stage, setStage] = useState<Stage>(isJewelleryCategoryId(initialType) ? 2 : 1);
  const [style, setStyle] = useState<StyleId>(DEFAULT_STYLE_ID);
  const [format, setFormat] = useState<PhotoFormatId>(DEFAULT_PHOTO_FORMAT);
  const [file, setFile] = useState<File | null>(null);
  const previewUrl = file ? previewFor(file) : null;
  /** True while the request stream is open (including the quality check). */
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<AgentStep | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [quality, setQuality] = useState<QualityStatus | null>(null);
  /** The last failure; its code also decides whether to suggest a new upload. */
  const [error, setError] = useState<StudioError | null>(null);
  /** Credit balance (null until loaded, or when billing is unavailable). */
  const [credits, setCredits] = useState<{
    balance: number;
    low: number;
    cost: number;
    /** Free sign-up credits (watermarked photos), or null when this account never got any. */
    free: { granted: number; left: number } | null;
  } | null>(null);
  /** Whether the shop has uploaded a logo (null until known), and whether to stamp it on this photo. */
  const [hasLogo, setHasLogo] = useState<boolean | null>(null);
  const [useLogo, setUseLogo] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/profile", { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { profile: { hasLogo: boolean } | null } | null) => setHasLogo(Boolean(body?.profile?.hasLogo)))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const abort = useRef<AbortController | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const fileRef = useRef<File | null>(null);
  useEffect(() => {
    fileRef.current = file;
  }, [file]);

  // The browser's Back / Forward buttons move between studio steps (each step has its own ?step= entry).
  useEffect(() => {
    const onPop = () => {
      const requested = stageFromUrl();
      if (!requested) return;
      // A step that needs a photo falls back to the upload step when there isn't one.
      setStage(requested === 4 && !fileRef.current ? 3 : requested);
      setError(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Load the credit balance, and reload it when the user comes back to this tab
  // (e.g. after buying credits in another tab).
  useEffect(() => {
    const controller = new AbortController();
    const load = () =>
      fetch("/api/billing/summary", { signal: controller.signal, cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then(
          (
            summary: {
              balance: number;
              lowCreditThreshold: number;
              creditsPerImage: number;
              freeCredits?: { granted: number; left: number } | null;
            } | null,
          ) => {
            if (summary) {
              setCredits({
                balance: summary.balance,
                low: summary.lowCreditThreshold,
                cost: summary.creditsPerImage,
                free: summary.freeCredits ?? null,
              });
            }
          },
        )
        .catch(() => undefined);
    load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const updateBalance = (balance: unknown, freeBalance?: unknown) => {
    if (typeof balance !== "number") return;
    setCredits((current) =>
      current
        ? {
            ...current,
            balance,
            free: current.free && typeof freeBalance === "number" ? { ...current.free, left: freeBalance } : current.free,
          }
        : current,
    );
  };

  // Cancel an in-flight run when leaving the page.
  useEffect(() => () => abort.current?.abort(), []);

  // Warn before closing the tab mid-generation.
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  function scrollTo(element: HTMLElement | null) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function go(next: Stage) {
    if (busy) return;
    if (next !== stage) {
      const url = new URL(window.location.href);
      url.searchParams.set("step", String(next));
      window.history.pushState(null, "", `${url.pathname}${url.search}`);
    }
    setStage(next);
    setError(null);
    requestAnimationFrame(() => scrollTo(top.current));
  }

  /** From an error on the last step: back to the upload step with the photo cleared. */
  function uploadDifferentPhoto() {
    releasePreview(file);
    setFile(null);
    setResult(null);
    setQuality(null);
    go(3);
  }

  function chooseCategory(id: JewelleryCategoryId) {
    setCategory(id);
    track("jewellery_type_selected", { type: id, source: "studio" });
    go(2);
  }

  async function selectFile(next: File | undefined) {
    if (!next) return;
    const problem = checkUpload(next) ?? ((await looksLikeSupportedImage(next)) ? null : "unreadable_format");
    if (problem) {
      track("image_upload_rejected", { reason: next.size === 0 ? "unreadable" : problem === "file_too_large" ? "size" : "type" });
      setError({ code: problem });
      return;
    }
    track("image_upload_selected", { mime: next.type || "unknown", size_kb: Math.round(next.size / 1024) });
    setError(null);
    if (next !== file) releasePreview(file);
    setFile(next);
    setResult(null);
    setQuality(null);
  }

  async function generate() {
    if (!file || busy) return;
    const controller = new AbortController();
    abort.current = controller;
    const chosen = { style, format, category, useLogo: hasLogo === true && useLogo };
    const startedAt = performance.now();
    let errorCode = "unknown";
    /** The server's own wording for the failure, when it sent one. */
    let serverMessage: string | undefined;
    track("photo_generation_requested", { style, format, type: category ?? "other" });

    setBusy(true);
    setError(null);
    setResult(null);
    setQuality(null);
    setRetrying(false);
    setStep("analysing");
    // On small screens the progress panel sits below the summary.
    if (window.matchMedia("(max-width: 1023px)").matches) scrollTo(resultRef.current);

    try {
      const body = new FormData();
      body.append("image", file);
      body.append("style", chosen.style);
      body.append("format", chosen.format);
      if (chosen.category) body.append("category", chosen.category);
      body.append("useLogo", chosen.useLogo ? "1" : "0");

      const response = await fetch("/api/generate", {
        method: "POST",
        body,
        headers: { Accept: "application/x-ndjson" },
        signal: controller.signal,
      });

      if (response.status === 401) {
        router.replace("/sign-in?next=%2Fcreate");
        return;
      }
      if (!response.ok || !response.body) {
        const payload = (await response.json().catch(() => null)) as { error?: string; errorCode?: string; balance?: number } | null;
        errorCode = payload?.errorCode ?? `http_${response.status}`;
        serverMessage = payload?.error || undefined;
        updateBalance(payload?.balance);
        throw new Error(serverMessage ?? errorCode);
      }

      let jewelleryType: string | undefined;
      let gotImage = false;
      for await (const event of readEvents(response)) {
        switch (event.type) {
          case "progress":
            setStep(event.step);
            setRetrying(false);
            break;
          case "retrying":
            setRetrying(true);
            break;
          case "analysis":
            jewelleryType = event.jewellery.jewelleryType;
            break;
          case "image":
            gotImage = true;
            track("photo_generation_shown", {
              style: chosen.style,
              format: chosen.format,
              seconds: Math.round((performance.now() - startedAt) / 1000),
            });
            updateBalance(event.credits?.balance, event.credits?.freeBalance);
            // Show the photo straight away; the quality check finishes in the background.
            setResult({
              image: event.image,
              // Always-fresh, ownership-checked link (the preview URL expires after 15 minutes).
              downloadUrl: `/api/generations/${encodeURIComponent(event.generationId)}/image?download=1`,
              downloadName: downloadFileName(jewelleryType, event.mimeType),
              jewelleryType,
              style: chosen.style,
              format: chosen.format,
              category: chosen.category,
            });
            break;
          case "complete":
            setQuality(event.status);
            updateBalance(event.credits?.balance, event.credits?.freeBalance);
            break;
          case "error":
            updateBalance(event.credits?.balance, event.credits?.freeBalance);
            if (gotImage) setQuality("unverified");
            else {
              errorCode = event.errorCode || "stream_error";
              serverMessage = event.error || undefined;
              throw new Error(serverMessage ?? errorCode);
            }
            break;
        }
      }
      if (!gotImage) throw new Error("The stream ended without a photo.");
      router.refresh(); // update the credit count in the sidebar
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof TypeError) errorCode = "network";
      track("photo_generation_client_failed", { error_code: errorCode });
      // Server failures are reported by the server; only unexpected browser-side errors go to error tracking.
      if (!(err instanceof Error) || (errorCode === "unknown" && !(err instanceof TypeError))) captureClientException(err, { source: "studio" });
      setResult(null);
      setError(err instanceof TypeError ? { code: "network" } : { code: errorCode, message: serverMessage });
    } finally {
      if (abort.current === controller) abort.current = null;
      setBusy(false);
      setStep(null);
      setRetrying(false);
    }
  }

  function tryAnotherStyle() {
    setResult(null);
    setQuality(null);
    go(2);
  }

  function startOver() {
    releasePreview(file);
    setFile(null);
    setResult(null);
    setQuality(null);
    setError(null);
    setCategory(null);
    go(1);
  }

  const outOfCredits = credits !== null && credits.balance < credits.cost;
  /** Only free credits left: the next photo will be watermarked (and "running low" would be noise). */
  const onlyFree = credits !== null && credits.free !== null && credits.balance > 0 && credits.free.left >= credits.balance;
  /** Free photos used up and no paid credits: show the upgrade prompt. */
  const freeUsedUp = outOfCredits && credits?.free != null && credits.free.left === 0;
  /** The next photo would be paid for with free credits (paid credits are used first). */
  const nextIsFree = credits !== null && credits.free !== null && !outOfCredits && credits.balance - credits.free.left < credits.cost;
  const lowCredits = credits !== null && !outOfCredits && !onlyFree && credits.balance <= credits.low;
  const ready = !!file && !busy && !outOfCredits;
  const formatInfo = PHOTO_FORMATS[format];
  const formatText = names.formats[format];
  const categoryName = category ? names.categories[category].label : t.chips.anyJewellery;
  const errorText = error ? createErrorMessage(locale, error.code, error.message) : null;

  return (
    <main id="main" className="px-5 pt-8 pb-24 sm:px-8 sm:pt-10 lg:px-12">
      <div ref={top} className="mx-auto w-full max-w-5xl scroll-mt-28">
        {/* Progress */}
        <div className="grid grid-cols-4 gap-1.5" aria-hidden>
          {([1, 2, 3, 4] as Stage[]).map((n) => (
            <span key={n} className={`h-1 ${n < stage ? "bg-obsidian" : n === stage ? "bg-champagne-deep" : "bg-obsidian/10"}`} />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {stage > 1 ? (
              <button
                type="button"
                onClick={() => go((stage - 1) as Stage)}
                disabled={busy}
                className="flex items-center gap-1 rounded-full border border-obsidian/25 py-1.5 pr-3.5 pl-2 text-xs font-medium tracking-[0.12em] uppercase hover:border-obsidian disabled:opacity-40"
              >
                <ChevronLeft aria-hidden className="size-4" />
                {t.back}
              </button>
            ) : null}
            <p className="text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
              {t.stepOf(stage, t.stages[stage])}
            </p>
          </div>
          {credits ? (
            <NextLink
              href="/billing"
              className="hidden items-center gap-2 rounded-full border border-obsidian/15 bg-white px-3.5 py-1.5 text-sm hover:border-obsidian/40 lg:inline-flex"
            >
              <Coins aria-hidden className="size-4 text-champagne-deep" />
              <span className="font-medium tabular-nums">{credits.balance}</span> {t.creditsWord(credits.balance)}
              <span className="text-ink-muted">{t.addCredits}</span>
            </NextLink>
          ) : null}
        </div>

        {/* Choices so far */}
        {stage > 1 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip onClick={() => go(1)} disabled={busy} label={t.chips.changeType}>
              {category ? <JewelleryIcon id={category} className="size-4 text-champagne-deep" /> : null}
              {categoryName}
            </Chip>
            {stage > 2 ? (
              <Chip onClick={() => go(2)} disabled={busy} label={t.chips.changeStyle}>
                {names.styles[style].name} · {formatInfo.aspectRatio}
              </Chip>
            ) : null}
            {stage > 3 && file ? (
              <Chip onClick={() => go(3)} disabled={busy} label={t.chips.changePhoto}>
                {t.chips.onePhoto}
              </Chip>
            ) : null}
          </div>
        ) : null}

        {freeUsedUp ? (
          // After the free photos: always visible (also on step 4, next to the result).
          <div role="status" className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-champagne bg-cream/70 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertCircle aria-hidden className="size-4 shrink-0 text-champagne-deep" />
              {t.freeUsed(credits!.free!.granted)}
            </span>
            <NextLink href="/billing" className="font-medium underline underline-offset-4">
              {t.upgrade}
            </NextLink>
          </div>
        ) : (outOfCredits || lowCredits || onlyFree) && stage !== 4 ? (
          <div role="status" className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-champagne-deep/30 bg-cream/70 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertCircle aria-hidden className="size-4 text-champagne-deep" />
              {outOfCredits ? t.noCredits : onlyFree ? t.freeLeft(credits!.balance) : t.lowCredits(credits!.balance)}
            </span>
            <NextLink href="/billing" className="font-medium underline underline-offset-4">
              {outOfCredits ? t.buyCredits : onlyFree ? t.upgrade : t.buyMore}
            </NextLink>
          </div>
        ) : null}

        {/* Step 1: jewellery type */}
        {stage === 1 ? (
          <section aria-labelledby="stage-title" className="mt-8">
            <StageTitle title={t.step1.title} subtitle={t.step1.subtitle} />
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {JEWELLERY_CATEGORY_IDS.map((id) => {
                const item = names.categories[id];
                const selected = id === category;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => chooseCategory(id)}
                      aria-pressed={selected}
                      className={`group relative block aspect-square w-full overflow-hidden bg-cream text-left outline-offset-2 focus-visible:outline-2 focus-visible:outline-obsidian ${
                        selected ? "ring-2 ring-obsidian ring-offset-2 ring-offset-ivory" : ""
                      }`}
                    >
                      <CategoryImage id={id} sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 45vw" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/10 to-transparent" />
                      {selected ? (
                        <span aria-hidden className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-full bg-ivory text-obsidian">
                          <Check className="size-4" strokeWidth={2} />
                        </span>
                      ) : null}
                      <span className="absolute inset-x-0 bottom-0 p-3.5 text-ivory">
                        <span className="block font-display text-xl leading-tight">{item.label}</span>
                        <span className="mt-0.5 block text-xs text-ivory/80">{item.sub}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {/* Step 2: style & size */}
        {stage === 2 ? (
          <section aria-labelledby="stage-title" className="mt-8">
            <StageTitle title={t.step2.title} subtitle={t.step2.subtitle} />
            <h3 className="eyebrow mt-8 mb-4 text-ink-muted">{t.step2.photoStyle}</h3>
            <StylePicker
              value={style}
              category={category}
              onChange={(next) => {
                setStyle(next);
                track("style_selected", { style: next });
              }}
              disabled={busy}
            />

            <h3 className="eyebrow mt-10 mb-4 text-ink-muted">{t.step2.photoSize}</h3>
            <fieldset className="min-w-0">
              <legend className="sr-only">{t.step2.photoSize}</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PHOTO_FORMAT_IDS.map((id) => {
                  const item = PHOTO_FORMATS[id];
                  const text = names.formats[id];
                  const [w, h] = item.aspectRatio.split(":").map(Number);
                  const selected = id === format;
                  return (
                    <label
                      key={id}
                      className={`group flex cursor-pointer flex-col gap-3 border bg-white p-3 transition-[border-color,box-shadow] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-champagne-deep ${
                        selected ? "border-obsidian shadow-[0_0_0_1px_var(--color-obsidian)]" : "border-obsidian/12 hover:border-obsidian/50"
                      }`}
                    >
                      <input type="radio" name="format" value={id} checked={selected} onChange={() => {
                          setFormat(id);
                          track("photo_size_selected", { format: id });
                        }}
                        className="sr-only"
                      />
                      {/* Live preview: the chosen style, cropped to this shape. */}
                      <span aria-hidden className="flex h-36 items-center justify-center bg-cream/70">
                        <span
                          className={`relative block overflow-hidden shadow-[0_6px_18px_-8px_rgba(23,22,19,0.45)] transition-transform duration-500 group-hover:scale-[1.03] ${
                            selected ? "ring-1 ring-obsidian" : ""
                          }`}
                          style={w >= h ? { width: w === h ? "6.5rem" : "9rem", aspectRatio: `${w} / ${h}` } : { height: "8rem", aspectRatio: `${w} / ${h}` }}
                        >
                          <Image src={stylePreviewFor(category, style, locale).image} alt="" fill sizes="160px" className="object-cover" />
                          <span className="absolute bottom-1 left-1 bg-obsidian/75 px-1.5 py-0.5 text-[0.625rem] font-semibold tracking-wider text-ivory">
                            {item.aspectRatio}
                          </span>
                        </span>
                      </span>
                      <span className="flex items-start justify-between gap-2 px-1">
                        <span>
                          <span className="block font-medium">{text.label}</span>
                          <span className="block text-xs text-ink-muted">{text.useFor}</span>
                        </span>
                        <span
                          aria-hidden
                          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${
                            selected ? "border-obsidian bg-obsidian text-ivory" : "border-obsidian/25"
                          }`}
                        >
                          {selected ? <Check className="size-3" strokeWidth={2.5} /> : null}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <ContinueButton onClick={() => go(3)}>{t.continue}</ContinueButton>
          </section>
        ) : null}

        {/* Step 3: upload */}
        {stage === 3 ? (
          <section aria-labelledby="stage-title" className="mt-8">
            <StageTitle
              title={t.step3.title}
              subtitle={t.step3.subtitle(category && category !== "other" ? names.categories[category].label : null)}
            />
            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
              <div>
                <UploadDrop previewUrl={previewUrl} fileName={file?.name} disabled={busy} onFile={selectFile} />
                {errorText ? (
                  <p role="alert" className="mt-2 text-sm text-[#9b2c2c]">
                    {errorText}
                  </p>
                ) : null}
              </div>
              <div className="border border-obsidian/10 bg-white p-5 text-sm">
                <p className="eyebrow text-champagne-deep">{t.step3.tipsTitle}</p>
                <ul className="mt-3 list-disc space-y-2 pl-4 text-ink-muted">
                  {t.step3.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
            <ContinueButton onClick={() => go(4)} disabled={!file}>
              {file ? t.step3.continueWithPhoto : t.step3.addPhotoToContinue}
            </ContinueButton>
          </section>
        ) : null}

        {/* Step 4: review & create */}
        {stage === 4 ? (
          <section aria-labelledby="stage-title" className="mt-8">
            <StageTitle title={t.step4.title} subtitle={t.step4.subtitle} />
            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
              <div>
                {previewUrl ? (
                  <figure className="w-32">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview blob */}
                    <img data-private-media src={previewUrl} alt={t.yourJewelleryPhoto} className="aspect-square w-full border border-obsidian/10 bg-white object-contain" />
                    <figcaption className="mt-1.5 truncate text-xs text-ink-muted">{file?.name}</figcaption>
                  </figure>
                ) : null}
                <dl className="mt-6 divide-y divide-obsidian/10 border border-obsidian/10 bg-white text-sm">
                  <Row label={t.step4.jewelleryType} value={categoryName} />
                  <Row label={t.step4.photoStyle} value={names.styles[style].name} />
                  <Row label={t.step4.photoSize} value={`${formatText.label} (${formatInfo.aspectRatio})`} />
                  {hasLogo === true ? (
                    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <label htmlFor="use-logo" className="flex min-w-0 cursor-pointer items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived logo URL */}
                        <img data-private-media src="/api/profile/logo" alt="" className="size-10 shrink-0 border border-obsidian/10 bg-[repeating-conic-gradient(#f1ede4_0_25%,#fff_0_50%)] bg-[length:10px_10px] object-contain p-1" />
                        <span className="min-w-0">
                          <span className="block font-medium">{t.step4.addMyLogo}</span>
                          <span className="block text-xs text-ink-muted">{t.step4.logoHint}</span>
                        </span>
                      </label>
                      <input
                        id="use-logo"
                        type="checkbox"
                        role="switch"
                        checked={useLogo}
                        disabled={busy}
                        onChange={(event) => setUseLogo(event.target.checked)}
                        className="size-5 shrink-0 cursor-pointer accent-obsidian"
                      />
                    </div>
                  ) : hasLogo === false ? (
                    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <span className="min-w-0">
                        <span className="eyebrow block text-ink-muted">{t.step4.shopLogo}</span>
                        <span className="block text-xs text-ink-muted">{t.step4.noLogoHint}</span>
                      </span>
                      <a href="/account#shop" target="_blank" rel="noopener" className="shrink-0 text-sm font-medium underline decoration-champagne underline-offset-4">
                        {t.step4.noLogo}
                      </a>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-4 bg-cream/60 px-5 py-4">
                    <dt className="eyebrow text-ink-muted">{t.step4.totalCost}</dt>
                    <dd className="text-right">
                      <span className="font-display text-2xl">
                        {t.credits(credits?.cost ?? 1)}
                      </span>
                      {credits ? <span className="block text-xs text-ink-muted">{t.step4.available(credits.balance)}</span> : null}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6">
                  {outOfCredits && !busy ? (
                    <a
                      href="/billing"
                      target="_blank"
                      rel="noopener"
                      className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark min-h-14 gap-2 text-base font-medium`}
                    >
                      <Coins aria-hidden className="size-4" />
                      {t.step4.getCreditsToCreate}
                      <span className="sr-only">{t.step4.opensNewTab}</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={generate}
                      disabled={!ready}
                      className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark min-h-14 gap-2 text-base font-medium disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {busy ? (
                        <>
                          <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" />
                          {result ? t.step4.checkingQuality : t.step4.creating}
                        </>
                      ) : (
                        <>
                          {result ? t.step4.createAgain : t.step4.createOne}
                          <ArrowRight aria-hidden className="size-4" />
                        </>
                      )}
                    </button>
                  )}
                  {nextIsFree && !busy ? <p className="mt-3 text-center text-xs text-champagne-deep">{t.watermarkNote}</p> : null}
                  <p className="mt-2 text-center text-xs text-ink-muted">
                    {outOfCredits ? t.step4.creditsTabNote : t.step4.refundNote}
                  </p>
                </div>
              </div>

              <aside ref={resultRef} aria-label={t.step4.yourPhoto} className="scroll-mt-28 lg:sticky lg:top-6 lg:self-start">
                <ResultPanel
                  style={result?.style ?? style}
                  previewUrl={previewUrl}
                  busy={busy}
                  step={step}
                  retrying={retrying}
                  result={result}
                  quality={quality}
                  error={errorText}
                  uploadProblem={!!error && UPLOAD_PROBLEM_CODES.has(error.code)}
                  onRetry={generate}
                  onUploadDifferent={uploadDifferentPhoto}
                  onTryAnotherStyle={tryAnotherStyle}
                  onStartOver={startOver}
                />
              </aside>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

function StageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <h1 id="stage-title" className="font-display text-[2.4rem] leading-[1.05] font-medium sm:text-5xl">
        {title}
      </h1>
      <p className="mt-3 text-ink-muted">{subtitle}</p>
    </>
  );
}

function Chip({ children, onClick, disabled, label }: { children: ReactNode; onClick: () => void; disabled: boolean; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      className="flex items-center gap-1.5 rounded-full border border-obsidian/15 bg-white px-3 py-1 text-xs font-medium hover:border-obsidian disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
      <dt className="eyebrow text-ink-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function ContinueButton({ children, onClick, disabled = false }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark mt-10 min-h-14 gap-2 text-sm font-medium tracking-[0.12em] uppercase disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
      <ArrowRight aria-hidden className="size-4" />
    </button>
  );
}
