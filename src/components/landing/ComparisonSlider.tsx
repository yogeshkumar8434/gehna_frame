"use client";

import Image from "next/image";
import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { ChevronsLeftRight } from "lucide-react";
import type { ComparisonPair } from "@/content/landing";
import { useLocale } from "@/i18n/LocaleProvider";
import { homeDemoText } from "@/i18n/messages/home-demo";

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/**
 * Draggable before/after comparison.
 * - Mouse & touch: drag anywhere on the image (vertical page scroll still works on touch).
 * - Keyboard: the handle is an ARIA slider (←/→, Shift for larger steps, Home/End, PageUp/PageDown).
 */
export function ComparisonSlider({ pairs }: { pairs: ComparisonPair[] }) {
  const t = homeDemoText[useLocale()].slider;
  const [activeId, setActiveId] = useState(pairs[0]?.id);
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const pair = pairs.find((p) => p.id === activeId) ?? pairs[0];

  const moveTo = useCallback((clientX: number) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(clamp(((clientX - rect.left) / rect.width) * 100));
  }, []);

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientX);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (dragging.current) moveTo(e.clientX);
  }

  function endDrag(e: PointerEvent<HTMLDivElement>) {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 10 : 2;
    const next: Record<string, number> = {
      ArrowLeft: position - step,
      ArrowDown: position - step,
      ArrowRight: position + step,
      ArrowUp: position + step,
      PageDown: position - 10,
      PageUp: position + 10,
      Home: 0,
      End: 100,
    };
    if (e.key in next) {
      e.preventDefault();
      setPosition(clamp(next[e.key]));
    }
  }

  if (!pair) return null;

  const rounded = Math.round(position);

  return (
    <div>
      {pairs.length > 1 ? (
        <ToggleButtonGroup
          aria-label={t.chooseExample}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={new Set([pair.id])}
          onSelectionChange={(keys) => {
            const [next] = keys;
            if (next != null) {
              setActiveId(String(next));
              setPosition(50);
            }
          }}
          className="mb-6 flex w-full flex-wrap rounded-none border border-obsidian/15 bg-transparent p-1"
        >
          {pairs.map((p) => (
            <ToggleButton
              key={p.id}
              id={p.id}
              className="min-h-11 flex-auto rounded-none px-4 text-[0.8125rem] font-medium tracking-[0.06em] data-[selected=true]:bg-obsidian data-[selected=true]:text-ivory"
            >
              {p.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      ) : null}

      <div
        ref={frame}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="group relative aspect-[4/5] w-full cursor-ew-resize touch-pan-y overflow-hidden bg-cream select-none"
      >
        {/* Before (full) */}
        <Image
          key={`${pair.id}-before`}
          src={pair.before.src}
          alt={pair.before.alt}
          placeholder="blur"
          sizes="(min-width: 1024px) 40rem, 92vw"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        {/* After (clipped from the left edge to the handle) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 0 0 ${position}%)` }}
        >
          <Image
            key={`${pair.id}-after`}
            src={pair.after.src}
            alt={pair.after.alt}
            placeholder="blur"
            sizes="(min-width: 1024px) 40rem, 92vw"
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute top-4 left-4 bg-obsidian/75 px-3 py-1.5 text-[0.6875rem] font-semibold tracking-[0.18em] text-ivory uppercase backdrop-blur-sm">
          {t.before}
        </span>
        <span className="pointer-events-none absolute top-4 right-4 flex flex-col items-end gap-1">
          <span className="bg-champagne px-3 py-1.5 text-[0.6875rem] font-semibold tracking-[0.18em] text-obsidian uppercase">
            {t.after}
          </span>
          <span className="bg-obsidian/70 px-2 py-0.5 text-[0.625rem] font-medium text-ivory backdrop-blur-sm">
            {pair.style}
          </span>
        </span>

        {/* Divider + handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-ivory shadow-[0_0_0_0.5px_rgba(23,22,19,0.25)]"
          style={{ left: `${position}%` }}
        />
        <div
          role="slider"
          tabIndex={0}
          aria-label={t.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={rounded}
          aria-valuetext={t.valueText(100 - rounded)}
          aria-orientation="horizontal"
          onKeyDown={onKeyDown}
          className="absolute top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-ivory/80 bg-obsidian/80 text-ivory shadow-lg backdrop-blur-sm transition-transform duration-300 group-active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
          style={{ left: `${position}%` }}
        >
          <ChevronsLeftRight aria-hidden className="size-5" strokeWidth={1.5} />
        </div>
      </div>
    </div>
  );
}
