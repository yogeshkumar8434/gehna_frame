"use client";

import { useRef, useState, type DragEvent } from "react";
import { ImagePlus, RefreshCw } from "lucide-react";
import { useLocale } from "@/i18n/LocaleProvider";
import { createText } from "@/i18n/messages/create";
import { ACCEPTED_TYPES } from "./generate-client";

type Props = {
  previewUrl: string | null;
  fileName?: string;
  disabled?: boolean;
  onFile: (file: File | undefined) => void;
};

/** Click, tap or drag-and-drop a single jewellery photo. */
export function UploadDrop({ previewUrl, fileName, disabled, onFile }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const t = createText[useLocale()];

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) onFile(event.dataTransfer.files?.[0]);
  }

  const fileInput = (
    <input
      ref={input}
      type="file"
      accept={ACCEPTED_TYPES}
      disabled={disabled}
      className="sr-only"
      onChange={(event) => {
        onFile(event.target.files?.[0]);
        // Allow re-selecting the same file after an error.
        event.target.value = "";
      }}
    />
  );

  if (previewUrl) {
    return (
      <div className="flex items-center gap-4 rounded-xs border border-obsidian/10 bg-white/60 p-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xs bg-cream sm:size-24">
          {/* Local object URL preview, so a plain img is the right fit. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-private-media src={previewUrl} alt={t.yourJewelleryPhoto} className="h-full w-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-obsidian">{t.upload.ready}</p>
          {fileName ? <p className="truncate text-xs text-ink-muted">{fileName}</p> : null}
        </div>
        <label
          className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xs border border-obsidian/25 px-3 text-sm text-obsidian transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-champagne-deep ${
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-obsidian"
          }`}
        >
          {fileInput}
          <RefreshCw aria-hidden className="size-4" />
          {t.upload.change}
        </label>
      </div>
    );
  }

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-xs border border-dashed px-6 py-8 text-center transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-champagne-deep ${
        dragging ? "border-champagne-deep bg-cream" : "border-obsidian/25 bg-white/60 hover:border-obsidian/50 hover:bg-white"
      }`}
    >
      {fileInput}
      <span className="grid size-12 place-items-center rounded-full bg-cream text-champagne-deep">
        <ImagePlus aria-hidden className="size-5" />
      </span>
      <span className="text-base font-medium text-obsidian">
        {dragging ? t.upload.dropHere : t.upload.addPhoto}
      </span>
      <span className="text-xs text-ink-muted">
        <span className="hidden sm:inline">{t.upload.dragOrClick}</span>
        {t.upload.formats}
      </span>
    </label>
  );
}
