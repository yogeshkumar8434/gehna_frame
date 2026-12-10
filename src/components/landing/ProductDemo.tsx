"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Check, Download, Pause, Play, Sparkles, Upload } from "lucide-react";
import { showcasePairs } from "@/content/media";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { PHOTOGRAPHY_STYLES, STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";

/**
 * A short, looping walkthrough of the studio, built from real GehnaFrame
 * images: upload a phone photo → pick a style → the AI plans and lights the
 * shot → download the finished photograph. Works like a muted video, but is
 * crisp at any size, weighs nothing extra and can be paused or stepped through.
 */

const PAIR = showcasePairs.jhumkaRoyal;
const CHOSEN: StyleId = "royal_rajasthan";
const SCENE_MS = 3600;

const SCENES = [
  { title: "Upload", caption: "Upload one phone photo of your jewellery." },
  { title: "Choose a style", caption: "Pick one of six photography styles." },
  { title: "AI creates", caption: "GehnaFrame studies the piece and plans the shot." },
  { title: "Download", caption: "Compare with your original and download." },
] as const;

const AI_STEPS = ["Reading the jewellery", "Planning the model & pose", "Lighting the scene", "Checking every detail"];

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduce;
}

export function ProductDemo({ className = "" }: { className?: string }) {
  const reduce = usePrefersReducedMotion();
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [tick, setTick] = useState(0); // restarts per-scene animations
  const frame = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Only play while on screen.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const autoplay = playing && visible && !reduce;
  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(() => {
      setScene((s) => (s + 1) % SCENES.length);
      setTick((t) => t + 1);
    }, SCENE_MS);
    return () => window.clearTimeout(id);
  }, [autoplay, scene, tick]);

  const goTo = useCallback((i: number) => {
    setScene(i);
    setTick((t) => t + 1);
  }, []);

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -7, y: ((e.clientX - r.left) / r.width - 0.5) * 9 });
  }

  const shownScene = scene;

  return (
    <div className={`demo-root ${className}`}>
      <div
        ref={frame}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        className="[perspective:1400px]"
      >
        <div
          className="relative overflow-hidden border border-obsidian/15 bg-white shadow-[0_40px_80px_-40px_rgba(23,22,19,0.55)] transition-transform duration-300 ease-out [transform-style:preserve-3d]"
          style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
        >
          {/* Window chrome */}
          <div className="flex items-center gap-2 border-b border-obsidian/10 bg-ivory px-4 py-2.5">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-obsidian/15" />
              <span className="size-2.5 rounded-full bg-obsidian/15" />
              <span className="size-2.5 rounded-full bg-obsidian/15" />
            </span>
            <span className="mx-auto rounded-full bg-white px-4 py-0.5 text-[0.7rem] text-ink-muted">gehnaframe.in/create</span>
            <span aria-hidden className="w-10" />
          </div>

          {/* Stage */}
          <div
            className="relative aspect-[16/11] bg-cream sm:aspect-[16/10]"
            role="img"
            aria-label={`Step ${shownScene + 1} of 4: ${SCENES[shownScene].caption}`}
          >
            <SceneUpload active={shownScene === 0} k={tick} />
            <SceneStyle active={shownScene === 1} k={tick} />
            <SceneCreate active={shownScene === 2} k={tick} />
            <SceneResult active={shownScene === 3} k={tick} />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing && !reduce ? "Pause walkthrough" : "Play walkthrough"}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-obsidian/20 text-obsidian transition-colors hover:bg-obsidian hover:text-ivory"
        >
          {playing && !reduce ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
        <ol className="grid flex-1 grid-cols-4 gap-2">
          {SCENES.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-current={i === shownScene ? "step" : undefined}
                className="group w-full text-left"
              >
                <span className="relative block h-0.5 overflow-hidden bg-obsidian/12">
                  <span
                    key={`${i}-${tick}-${autoplay}`}
                    className={`absolute inset-y-0 left-0 bg-champagne-deep ${
                      i < shownScene ? "w-full" : i === shownScene ? (autoplay ? "animate-[demo-progress_linear_forwards]" : "w-full") : "w-0"
                    }`}
                    style={i === shownScene && autoplay ? { animationDuration: `${SCENE_MS}ms` } : undefined}
                  />
                </span>
                <span
                  className={`mt-2 block truncate text-[0.7rem] font-medium tracking-[0.08em] uppercase sm:text-xs ${
                    i === shownScene ? "text-obsidian" : "text-ink-muted group-hover:text-obsidian"
                  }`}
                >
                  <span className="sm:hidden">
                    {i + 1}
                    <span className="sr-only">. {s.title}</span>
                  </span>
                  <span className="hidden sm:inline">
                    {i + 1}. {s.title}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-ink-muted">
        {SCENES[shownScene].caption}
      </p>
    </div>
  );
}

function Layer({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div
      aria-hidden
      className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] ${
        active ? "opacity-100" : "pointer-events-none scale-[0.985] opacity-0"
      }`}
    >
      {children}
    </div>
  );
}

function SceneUpload({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <div className="flex h-full items-center justify-center gap-6 p-6 sm:gap-10 sm:p-10">
        <div className="hidden h-full max-h-[78%] flex-1 flex-col items-center justify-center border border-dashed border-champagne-deep/50 bg-white/60 text-center sm:flex">
          <Upload className="size-6 text-champagne-deep" strokeWidth={1.5} aria-hidden />
          <p className="mt-3 font-display text-lg">Drop your jewellery photo</p>
          <p className="mt-1 text-xs text-ink-muted">JPG, PNG or WebP · any phone camera</p>
        </div>
        <div key={active ? `u-${k}` : "u"} className={`relative h-full max-h-[86%] ${active ? "animate-[demo-rise_900ms_var(--ease-luxe)_both]" : ""}`}>
          <div className="relative aspect-[4/5] h-full overflow-hidden border-[6px] border-white bg-white shadow-xl">
            <Image src={PAIR.before.src} alt="" fill sizes="(min-width: 1024px) 18vw, 40vw" className="object-cover" />
          </div>
          <div className="absolute inset-x-0 -bottom-6 h-1 overflow-hidden bg-obsidian/10">
            <span
              key={active ? `p-${k}` : "p"}
              className={`block h-full bg-champagne-deep ${active ? "animate-[demo-progress_1800ms_300ms_ease-out_both]" : "w-0"}`}
            />
          </div>
          <p className="absolute -bottom-12 left-0 text-[0.7rem] tracking-[0.1em] text-ink-muted uppercase">Phone photo · uploading</p>
        </div>
      </div>
    </Layer>
  );
}

function SceneStyle({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <div className="grid h-full grid-cols-3 grid-rows-2 gap-2 p-4 sm:gap-3 sm:p-8">
        {STYLE_IDS.map((id, i) => {
          const chosen = id === CHOSEN;
          return (
            <figure
              key={active ? `${id}-${k}` : id}
              className={`relative overflow-hidden ${active ? "animate-[demo-fade_600ms_both]" : ""} ${
                chosen && active ? "animate-[demo-choose_2600ms_both]" : ""
              }`}
              style={active ? { animationDelay: chosen ? "0ms" : `${i * 70}ms` } : undefined}
            >
              <Image src={STYLE_PREVIEWS[id].image} alt="" fill sizes="(min-width: 1024px) 14vw, 28vw" className="object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian/85 to-transparent px-2 pt-6 pb-1.5 text-[0.6rem] font-medium text-ivory sm:text-xs">
                {PHOTOGRAPHY_STYLES[id].name}
              </figcaption>
              {chosen ? (
                <span
                  key={active ? `c-${k}` : "c"}
                  className={`absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-champagne text-obsidian ${
                    active ? "animate-[demo-pop_400ms_1500ms_both]" : "opacity-0"
                  }`}
                >
                  <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
                </span>
              ) : null}
            </figure>
          );
        })}
      </div>
    </Layer>
  );
}

function SceneCreate({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <div className="flex h-full items-center gap-6 p-6 sm:gap-10 sm:p-10">
        <div className="relative aspect-[4/5] h-full max-h-[88%] overflow-hidden bg-obsidian">
          <Image src={PAIR.after.src} alt="" fill sizes="(min-width: 1024px) 18vw, 40vw" className="scale-105 object-cover opacity-40 blur-md" />
          <span
            key={active ? `s-${k}` : "s"}
            className={`absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(180,154,105,0.45)_50%,transparent_70%)] bg-[length:250%_100%] ${
              active ? "animate-[demo-shimmer_1600ms_linear_infinite]" : ""
            }`}
          />
          <Sparkles className="absolute top-1/2 left-1/2 size-8 -translate-1/2 text-champagne" strokeWidth={1.25} aria-hidden />
        </div>
        <ul className="flex-1 space-y-3 sm:space-y-4">
          {AI_STEPS.map((step, i) => (
            <li
              key={active ? `${step}-${k}` : step}
              className={`flex items-center gap-3 text-sm sm:text-base ${active ? "animate-[demo-fade_500ms_both]" : ""}`}
              style={active ? { animationDelay: `${300 + i * 650}ms` } : undefined}
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-champagne-deep/50 text-champagne-deep">
                <Check className="size-3.5" strokeWidth={2} aria-hidden />
              </span>
              {step}
            </li>
          ))}
        </ul>
      </div>
    </Layer>
  );
}

function SceneResult({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <div className="flex h-full items-center justify-center gap-5 p-6 sm:gap-8 sm:p-10">
        <div className="relative hidden aspect-[4/5] h-[46%] self-end overflow-hidden border-4 border-white shadow-md sm:block">
          <Image src={PAIR.before.src} alt="" fill sizes="12vw" className="object-cover" />
          <span className="absolute top-1.5 left-1.5 bg-white/90 px-1.5 py-0.5 text-[0.55rem] font-medium tracking-[0.12em] uppercase">Before</span>
        </div>
        <div className="relative aspect-[4/5] h-full max-h-[92%] overflow-hidden shadow-2xl">
          <div key={active ? `r-${k}` : "r"} className={`absolute inset-0 ${active ? "animate-[demo-wipe_1100ms_var(--ease-luxe)_both]" : ""}`}>
            <Image src={PAIR.after.src} alt="" fill sizes="(min-width: 1024px) 22vw, 50vw" className="object-cover" />
          </div>
          <span className="absolute top-2 left-2 bg-obsidian/80 px-2 py-0.5 text-[0.6rem] font-medium tracking-[0.12em] text-champagne uppercase">
            After · {PAIR.style}
          </span>
        </div>
        <div className="hidden flex-col gap-3 lg:flex">
          <span
            key={active ? `d-${k}` : "d"}
            className={`flex items-center gap-2 bg-obsidian px-4 py-2.5 text-sm text-ivory ${active ? "animate-[demo-pop_450ms_1200ms_both]" : ""}`}
          >
            <Download className="size-4" aria-hidden /> Download
          </span>
          <span className="text-xs text-ink-muted">Ready for your store</span>
        </div>
      </div>
    </Layer>
  );
}
