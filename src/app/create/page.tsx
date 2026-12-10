"use client";

import { trackEvent } from "@/lib/analytics";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { buttonVariants } from "@heroui/styles";
import { AlertCircle, ArrowRight, Coins, Loader2 } from "lucide-react";
import {
  DEFAULT_STYLE_ID,
  PHOTOGRAPHY_STYLES,
  type StyleId,
} from "@/lib/agent/photography-styles";
import {
  checkUpload,
  downloadFileName,
  readEvents,
  type AgentStep,
  type QualityStatus,
} from "@/components/create/generate-client";
import { ResultPanel, type Result } from "@/components/create/ResultPanel";
import { StylePicker } from "@/components/create/StylePicker";
import { UploadDrop } from "@/components/create/UploadDrop";

const FALLBACK_ERROR =
  "Something went wrong while creating your photo. Please try again.";

export default function CreatePage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [style, setStyle] = useState<StyleId>(DEFAULT_STYLE_ID);
  /** True while the request stream is open (including the quality check). */
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<AgentStep | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [quality, setQuality] = useState<QualityStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Credit balance (null until loaded, or when billing is unavailable). */
  const [credits, setCredits] = useState<{
    balance: number;
    low: number;
    cost: number;
  } | null>(null);

  const abort = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const stylesRef = useRef<HTMLElement>(null);

  // Release the local preview when it changes or the page unmounts.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Load the credit balance once.
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/billing/summary", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          summary: {
            balance: number;
            lowCreditThreshold: number;
            creditsPerImage: number;
          } | null,
        ) => {
          if (summary)
            setCredits({
              balance: summary.balance,
              low: summary.lowCreditThreshold,
              cost: summary.creditsPerImage,
            });
        },
      )
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const updateBalance = (balance: unknown) => {
    if (typeof balance === "number")
      setCredits((current) => (current ? { ...current, balance } : current));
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

  function selectFile(next: File | undefined) {
    if (!next) return;
    const problem = checkUpload(next);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setPreviewUrl(URL.createObjectURL(next));
    setFile(next);
    setResult(null);
    setQuality(null);
  }

  function scrollTo(element: HTMLElement | null) {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    element?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }

  async function generate() {
    if (!file || busy) return;
    const controller = new AbortController();
    abort.current = controller;
    const chosenStyle = style;

    setBusy(true);
    setError(null);
    setResult(null);
    setQuality(null);
    setRetrying(false);
    setStep("analysing");
    // On small screens the progress panel sits below the controls.
    if (window.matchMedia("(max-width: 1023px)").matches)
      scrollTo(resultRef.current);

    try {
      const body = new FormData();
      body.append("image", file);
      body.append("style", chosenStyle);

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
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
          balance?: number;
        } | null;
        updateBalance(payload?.balance);
        throw new Error(payload?.error || FALLBACK_ERROR);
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
            trackEvent("photo-generated", { style: chosenStyle });
            updateBalance(event.credits?.balance);
            // Show the photo straight away; the quality check finishes in the background.
            setResult({
              image: event.image,
              // Always-fresh, ownership-checked link (the preview URL expires after 15 minutes).
              downloadUrl: `/api/generations/${encodeURIComponent(event.generationId)}/image?download=1`,
              downloadName: downloadFileName(jewelleryType, event.mimeType),
              jewelleryType,
              style: chosenStyle,
            });
            break;
          case "complete":
            setQuality(event.status);
            updateBalance(event.credits?.balance);
            break;
          case "error":
            updateBalance(event.credits?.balance);
            if (gotImage) setQuality("unverified");
            else throw new Error(event.error || FALLBACK_ERROR);
            break;
        }
      }
      if (!gotImage) throw new Error(FALLBACK_ERROR);
    } catch (err) {
      if (controller.signal.aborted) return;
      setResult(null);
      setError(
        err instanceof TypeError
          ? "Connection lost. Check your internet and try again."
          : err instanceof Error
            ? err.message
            : FALLBACK_ERROR,
      );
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
    scrollTo(stylesRef.current);
  }

  function startOver() {
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setQuality(null);
    setError(null);
    window.scrollTo({ top: 0 });
  }

  const outOfCredits = credits !== null && credits.balance < credits.cost;
  const lowCredits =
    credits !== null && !outOfCredits && credits.balance <= credits.low;
  const ready = !!file && !busy && !outOfCredits;
  const uploadError = error && !file ? error : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow text-champagne-deep">Studio</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.05] text-obsidian sm:text-5xl">
            Create a photoshoot
          </h1>
          <p className="mt-3 text-base text-ink-muted">
            Add a photo, pick a look, and we&apos;ll do the rest.
          </p>
        </div>
        {credits ? (
          <NextLink
            href="/billing"
            className="inline-flex items-center gap-2 rounded-full border border-obsidian/15 bg-white px-4 py-2 text-sm text-obsidian hover:border-obsidian/40"
          >
            <Coins aria-hidden className="size-4 text-champagne-deep" />
            <span className="font-medium tabular-nums">
              {credits.balance}
            </span>{" "}
            {credits.balance === 1 ? "credit" : "credits"}
            <span className="text-ink-muted">· Add</span>
          </NextLink>
        ) : null}
      </header>

      {outOfCredits || lowCredits ? (
        <div
          role="status"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-champagne-deep/30 bg-cream/70 px-4 py-3 text-sm text-obsidian"
        >
          <span className="flex items-center gap-2">
            <AlertCircle aria-hidden className="size-4 text-champagne-deep" />
            {outOfCredits
              ? "You have no credits yet. Choose a plan or top-up to start creating photos."
              : `Only ${credits!.balance} ${credits!.balance === 1 ? "credit" : "credits"} left.`}
          </span>
          <NextLink
            href="/billing"
            className="font-medium underline underline-offset-4"
          >
            {outOfCredits ? "Get credits" : "Top up"}
          </NextLink>
        </div>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-14">
        <div className="space-y-10">
          <Step number={1} title="Your jewellery">
            <UploadDrop
              previewUrl={previewUrl}
              fileName={file?.name}
              disabled={busy}
              onFile={selectFile}
            />
            {uploadError ? (
              <p role="alert" className="mt-2 text-sm text-[#9b2c2c]">
                {uploadError}
              </p>
            ) : (
              <p className="mt-2 text-xs text-ink-muted">
                Best results: one piece, in focus, good light.
              </p>
            )}
          </Step>

          <Step number={2} title="Choose a style" ref={stylesRef}>
            <StylePicker value={style} onChange={setStyle} disabled={busy} />
          </Step>

          <Step number={3} title="Create">
            {outOfCredits && !busy ? (
              <NextLink
                href="/billing"
                className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark min-h-14 gap-2 text-base font-medium`}
              >
                <Coins aria-hidden className="size-4" />
                Get credits to create
              </NextLink>
            ) : (
              <button
                type="button"
                onClick={generate}
                disabled={!ready}
                className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark min-h-14 gap-2 text-base font-medium disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {busy ? (
                  <>
                    <Loader2
                      aria-hidden
                      className="size-4 motion-safe:animate-spin"
                    />
                    {result ? "Checking quality…" : "Creating your photo…"}
                  </>
                ) : (
                  <>
                    Create{" "}
                    {PHOTOGRAPHY_STYLES[style].withModel ? "model" : "product"}{" "}
                    photo
                    <ArrowRight aria-hidden className="size-4" />
                  </>
                )}
              </button>
            )}
            <p className="mt-2 text-center text-xs text-ink-muted">
              {!file
                ? "Add a photo first"
                : credits
                  ? `Uses ${credits.cost} ${credits.cost === 1 ? "credit" : "credits"} · refunded if it fails · about a minute`
                  : "Takes about a minute"}
            </p>
          </Step>
        </div>

        <aside
          ref={resultRef}
          aria-label="Your photo"
          className="scroll-mt-6 lg:sticky lg:top-6 lg:self-start"
        >
          <ResultPanel
            style={result?.style ?? style}
            previewUrl={previewUrl}
            busy={busy}
            step={step}
            retrying={retrying}
            result={result}
            quality={quality}
            error={file ? error : null}
            onRetry={generate}
            onTryAnotherStyle={tryAnotherStyle}
            onStartOver={startOver}
          />
        </aside>
      </div>
    </main>
  );
}

function Step({
  number,
  title,
  children,
  ref,
}: {
  number: number;
  title: string;
  children: ReactNode;
  ref?: Ref<HTMLElement>;
}) {
  const id = `step-${number}`;
  return (
    <section ref={ref} aria-labelledby={id} className="scroll-mt-6">
      <h2 id={id} className="mb-4 flex items-center gap-3 text-obsidian">
        <span className="grid size-7 place-items-center rounded-full bg-obsidian text-xs font-semibold text-ivory">
          {number}
        </span>
        <span className="font-display text-2xl leading-none">{title}</span>
      </h2>
      {children}
    </section>
  );
}
