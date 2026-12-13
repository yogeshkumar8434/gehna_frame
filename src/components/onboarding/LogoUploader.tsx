"use client";

import { Button } from "@heroui/react";
import { ImageUp, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { onboardingText } from "@/i18n/messages/onboarding";
import { LogoPreview, logoToneFromImage, type PreviewLogo } from "./LogoPreview";
import { deleteLogo, saveLogoSize, uploadLogo } from "./profile-client";
import { DEFAULT_LOGO_SIZE, LOGO_SIZE_IDS, type LogoSize } from "@/lib/branding/placement";
import { apiErrorText } from "./ShopDetailsForm";

const ACCEPT = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

type Status = { kind: "idle" } | { kind: "uploading" } | { kind: "saved" } | { kind: "removed" } | { kind: "error"; message: string };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

/**
 * Logo upload with an instant preview on a real sample photo.
 * Tap or drag a file -> shown on the example straight away -> uploaded to
 * POST /api/profile/logo (re-checked and cleaned on the server). Remove with DELETE.
 */
export function LogoUploader({
  initialHasLogo = false,
  initialSize = DEFAULT_LOGO_SIZE,
  onChange,
  onBusyChange,
}: {
  initialHasLogo?: boolean;
  /** The saved logo size (small by default). */
  initialSize?: LogoSize;
  /** Called with true after a successful upload, false after removal. */
  onChange?: (hasLogo: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const t = onboardingText[useLocale()];
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [logo, setLogo] = useState<PreviewLogo | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState<LogoSize>(initialSize);
  const [sizeNote, setSizeNote] = useState<"saved" | "error" | null>(null);
  async function chooseSize(next: LogoSize) {
    if (next === size) return;
    const previous = size;
    setSize(next); // the preview follows at once; the server keeps it for future photos
    setSizeNote(null);
    const result = await saveLogoSize(next);
    if (result.ok) setSizeNote("saved");
    else {
      setSize(previous);
      setSizeNote("error");
    }
  }
  const objectUrl = useRef<string | null>(null);
  const busy = status.kind === "uploading";

  // Show the saved logo (normalised PNG) when the account already has one.
  useEffect(() => {
    if (!initialHasLogo) return;
    let cancelled = false;
    const src = `/api/profile/logo?v=${Date.now()}`;
    loadImage(src)
      .then((img) => {
        if (!cancelled) setLogo((current) => current ?? { src, width: img.naturalWidth, height: img.naturalHeight, tone: null });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [initialHasLogo]);

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  async function handleFile(file: File | undefined) {
    if (!file || busy) return;
    if (file.size > MAX_BYTES) return setStatus({ kind: "error", message: t.errors.logo.too_large });
    if (file.type && !ACCEPT.includes(file.type)) return setStatus({ kind: "error", message: t.errors.logo.unsupported_type });

    const previous = logo;
    const url = URL.createObjectURL(file);
    let preview: PreviewLogo;
    try {
      const img = await loadImage(url);
      preview = { src: url, width: img.naturalWidth, height: img.naturalHeight, tone: logoToneFromImage(img) };
    } catch {
      URL.revokeObjectURL(url);
      return setStatus({ kind: "error", message: t.errors.logo.unreadable });
    }
    const oldUrl = objectUrl.current;
    objectUrl.current = url;
    setLogo(preview);
    setStatus({ kind: "uploading" });

    const result = await uploadLogo(file);
    if (!result.ok) {
      setLogo(previous);
      objectUrl.current = oldUrl;
      URL.revokeObjectURL(url);
      setStatus({ kind: "error", message: apiErrorText(t, result.code) });
      return;
    }
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    // Keep the local image (instant, no extra request) but size it like the cleaned server copy.
    setLogo({ ...preview, width: result.width || preview.width, height: result.height || preview.height });
    setStatus({ kind: "saved" });
    // Then show the cleaned copy the server stored (trimmed edges), exactly what photos will get.
    loadImage(result.logoUrl)
      .then((img) =>
        setLogo((current) => (current?.src === url ? { ...current, src: result.logoUrl, width: img.naturalWidth, height: img.naturalHeight } : current)),
      )
      .catch(() => undefined);
    onChange?.(true);
  }

  async function remove() {
    if (busy) return;
    setStatus({ kind: "uploading" });
    const result = await deleteLogo();
    if (!result.ok) return setStatus({ kind: "error", message: apiErrorText(t, result.code) });
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setLogo(null);
    setStatus({ kind: "removed" });
    onChange?.(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className="grid items-start gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] md:gap-10">
      <div className="order-2 flex flex-col gap-4 md:order-1">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPT.join(",")}
          className="sr-only"
          disabled={busy}
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`group flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 border border-dashed px-5 py-7 text-center transition-colors duration-300 ease-luxe focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-champagne-deep ${
            dragging ? "border-champagne-deep bg-cream" : "border-obsidian/25 bg-ivory/60 hover:border-champagne-deep hover:bg-cream/60"
          } ${busy ? "pointer-events-none opacity-70" : ""}`}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-obsidian text-champagne transition-transform duration-300 ease-luxe motion-safe:group-hover:-translate-y-0.5">
            <ImageUp aria-hidden strokeWidth={1.5} className="size-5" />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-[0.9375rem] font-medium text-obsidian">{logo ? t.logo.change : t.logo.drop}</span>
            <span className="hidden text-sm text-ink-muted sm:block">{t.logo.dropDesktop}</span>
            <span className="text-xs text-ink-muted">{t.logo.formats}</span>
          </span>
        </label>

        <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-muted">
          <Sparkles aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-champagne-deep" />
          {t.logo.tip}
        </p>

        <div aria-live="polite" className="min-h-6 text-sm">
          {status.kind === "uploading" ? (
            <span className="inline-flex items-center gap-2 text-ink-muted">
              <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-champagne border-t-transparent motion-reduce:animate-none" />
              {t.logo.uploading}
            </span>
          ) : status.kind === "saved" ? (
            <span className="text-champagne-deep">{t.logo.uploaded}</span>
          ) : status.kind === "removed" ? (
            <span className="text-ink-muted">{t.logo.removed}</span>
          ) : status.kind === "error" ? (
            <span role="alert" className="text-danger">
              {status.message}
            </span>
          ) : null}
        </div>

        {logo && !busy ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-obsidian">{t.logo.sizeLabel}</legend>
            <div className="mt-2 inline-flex w-full max-w-xs border border-obsidian/15 bg-white p-1">
              {LOGO_SIZE_IDS.map((id) => (
                <label
                  key={id}
                  className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center text-sm transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-champagne-deep ${
                    size === id ? "bg-obsidian text-ivory" : "text-ink-muted hover:text-obsidian"
                  }`}
                >
                  <input type="radio" name="logo-size" value={id} checked={size === id} onChange={() => void chooseSize(id)} className="sr-only" />
                  {t.logo.sizes[id]}
                </label>
              ))}
            </div>
            <p className="text-xs text-ink-muted" aria-live="polite">
              {sizeNote === "saved" ? t.logo.sizeSaved : sizeNote === "error" ? t.errors.generic : t.logo.sizeHint}
            </p>
          </fieldset>
        ) : null}

        {logo && !busy ? (
          <Button variant="ghost" onPress={remove} className="min-h-11 self-start px-3 text-sm text-ink-muted hover:text-obsidian">
            <Trash2 aria-hidden strokeWidth={1.5} className="size-4" />
            {t.logo.remove}
          </Button>
        ) : null}
      </div>

      <div className="order-1 mx-auto w-full max-w-[15rem] sm:max-w-[18rem] md:order-2 md:max-w-[21rem]">
        <LogoPreview logo={logo} busy={busy} size={size} />
      </div>
    </div>
  );
}
