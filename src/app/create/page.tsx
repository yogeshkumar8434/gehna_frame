"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type GeneratedImage = {
  /** Short-lived (15 min) presigned preview URL of the stored image. */
  image: string;
  /** Always-fresh, ownership-checked download link (redirects to a new presigned URL). */
  downloadUrl: string;
  mimeType: string;
  /** Jewellery type detected by the agent, e.g. "jhumka earrings". */
  jewelleryType?: string;
};

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp";

function isAllowed(file: File) {
  if (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp") {
    return true;
  }
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png") ||
    name.endsWith(".webp")
  );
}

type AgentStep = "analysing" | "planning" | "generating" | "verifying";

const STEP_LABELS: Record<AgentStep, string> = {
  analysing: "Analysing your jewellery…",
  planning: "Planning the photoshoot…",
  generating: "Generating the model photo…",
  verifying: "Checking quality…",
};

type Quality = { status: "passed" | "needs_review" | "unverified"; summary?: string };

type StreamEvent =
  | { type: "progress"; step: AgentStep }
  | { type: "retrying"; step: AgentStep; attempt: number; delayMs: number }
  | { type: "analysis"; jewellery: { jewelleryType?: string } }
  | { type: "plan" }
  | { type: "image"; generationId: string; image: string; downloadUrl: string; mimeType: string }
  | { type: "complete"; status: Quality["status"]; verification?: { summary?: string } }
  | { type: "error"; error?: string };

/** Read newline-delimited JSON events from the streaming API response. */
async function* readEvents(response: Response): AsyncGenerator<StreamEvent> {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) yield JSON.parse(line) as StreamEvent;
  }
  if (buffer.trim()) yield JSON.parse(buffer) as StreamEvent;
}

function extensionFor(mimeType: string) {
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/webp") return "webp";
  return "png";
}

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedImage | null>(null);
  /** True while the request stream is open (including quality checking). */
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<AgentStep | null>(null);
  /** Set while Google is overloaded and the agent is waiting to retry. */
  const [retrying, setRetrying] = useState(false);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function selectFile(next: File | undefined) {
    setError(null);
    if (!next) return;

    if (!isAllowed(next)) {
      setError("Use a JPG, PNG, or WebP image.");
      return;
    }

    if (next.size > MAX_BYTES) {
      setError("Image must be 8 MB or smaller.");
      return;
    }

    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(next);
    });
    setFile(next);
    setGenerated(null);
  }

  async function generate() {
    if (!file || busy) return;

    setBusy(true);
    setError(null);
    setGenerated(null);
    setQuality(null);
    setStep("analysing");

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch("/api/generate", {
        method: "POST",
        body,
        headers: { Accept: "application/x-ndjson" },
      });

      if (response.status === 401) {
        // Session expired or signed out in another tab.
        router.replace("/sign-in?next=%2Fcreate");
        return;
      }
      if (!response.ok || !response.body) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Image generation failed.");
      }

      let jewelleryType: string | undefined;
      let gotImage = false;
      for await (const event of readEvents(response)) {
        if (event.type === "progress") {
          setStep(event.step);
          setRetrying(false);
        } else if (event.type === "retrying") setRetrying(true);
        else if (event.type === "analysis") jewelleryType = event.jewellery.jewelleryType;
        else if (event.type === "image") {
          gotImage = true;
          // Show the photo immediately; quality verification continues in the background.
          setGenerated({
            image: event.image,
            downloadUrl: `/api/generations/${encodeURIComponent(event.generationId)}/image?download=1`,
            mimeType: event.mimeType,
            jewelleryType,
          });
        } else if (event.type === "complete") {
          setQuality({ status: event.status, summary: event.verification?.summary });
        } else if (event.type === "error") {
          if (gotImage) setQuality({ status: "unverified", summary: event.error });
          else throw new Error(event.error || "Image generation failed.");
        }
      }
      if (!gotImage) throw new Error("Image generation failed.");
    } catch (err) {
      setGenerated(null);
      setError(err instanceof Error ? err.message : "Image generation failed.");
    } finally {
      setBusy(false);
      setStep(null);
      setRetrying(false);
    }
  }

  const loading = busy && !generated;
  const checking = busy && !!generated;

  const slug =
    generated?.jewelleryType
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "jewellery";
  const downloadName = `gehnaframe-${slug}.${extensionFor(generated?.mimeType ?? "image/png")}`;

  return (
    <div className="min-h-full bg-stone-50 text-stone-900">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="max-w-2xl">
          <p className="text-sm font-medium tracking-wide text-amber-800">GehnaFrame</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Model wearing demo
          </h1>
          <p className="mt-3 text-base leading-7 text-stone-600">
            Upload one jewellery photo. GehnaFrame detects the piece, plans the shot,
            and generates a single photorealistic close-up of an adult model wearing it.
          </p>
        </header>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <label className="flex min-h-52 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-8 text-center hover:border-amber-700">
              <input
                type="file"
                accept={ACCEPT}
                className="sr-only"
                onChange={(event) => selectFile(event.target.files?.[0])}
              />
              <span className="text-sm font-medium text-stone-800">
                {file ? "Replace jewellery photo" : "Upload jewellery photo"}
              </span>
              <span className="mt-1 text-sm text-stone-500">JPG, PNG, or WebP, up to 8 MB</span>
              {file ? (
                <span className="mt-3 max-w-full truncate text-sm text-amber-900">{file.name}</span>
              ) : null}
            </label>

            <div className="flex flex-col gap-5">
              <button
                type="button"
                onClick={generate}
                disabled={!file || busy}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-stone-900 px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {loading ? "Generating image…" : checking ? "Checking quality…" : "Generate Image"}
              </button>

              {error ? (
                <p role="alert" className="text-sm leading-6 text-red-700">
                  {error}
                </p>
              ) : (
                <p className="text-sm leading-6 text-stone-500">
                  Generation uses the jewellery photo as a reference and returns one 4:5 image.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <figure className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <figcaption className="border-b border-stone-200 px-4 py-3 text-sm font-medium">
              Original
            </figcaption>
            <div className="flex aspect-[4/5] items-center justify-center bg-stone-100">
              {previewUrl ? (
                // Blob previews are local object URLs, so a plain img is the right fit.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Uploaded jewellery"
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="px-6 text-center text-sm text-stone-500">
                  Your jewellery photo will appear here.
                </p>
              )}
            </div>
          </figure>

          <figure className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <figcaption className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
              <span className="text-sm font-medium">
                Generated
                {checking ? (
                  <span className="ml-2 text-xs font-normal text-stone-500">Checking quality…</span>
                ) : quality ? (
                  <span
                    title={quality.summary}
                    className={`ml-2 rounded px-1.5 py-0.5 text-xs font-normal ${
                      quality.status === "passed"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-amber-50 text-amber-900"
                    }`}
                  >
                    {quality.status === "passed"
                      ? "Quality check passed"
                      : quality.status === "needs_review"
                        ? "Needs review"
                        : "Not verified"}
                  </span>
                ) : null}
              </span>
              {generated ? (
                <a
                  href={generated.downloadUrl}
                  download={downloadName}
                  className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Download
                </a>
              ) : null}
            </figcaption>
            <div className="flex aspect-[4/5] items-center justify-center bg-stone-100">
              {loading ? (
                <div className="flex flex-col items-center gap-3 px-6 text-center">
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-stone-800" />
                  <p className="text-sm font-medium text-stone-700">
                    {step ? STEP_LABELS[step] : "Starting…"}
                  </p>
                  <p className="text-xs text-stone-500">
                    {retrying
                      ? "Our AI provider is busy — still trying, please keep this page open."
                      : "Usually 30–60 seconds."}
                  </p>
                </div>
              ) : generated ? (
                // The result is a data URL returned by the API.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={generated.image}
                  alt={`Generated model wearing the ${generated.jewelleryType ?? "jewellery"}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="px-6 text-center text-sm text-stone-500">
                  The model-wearing image will appear beside the original.
                </p>
              )}
            </div>
          </figure>
        </section>
      </main>
    </div>
  );
}
