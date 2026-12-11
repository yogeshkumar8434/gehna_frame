"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Coins, Download, Images, LayoutGrid, MousePointer2, Sparkles, Upload, WandSparkles } from "lucide-react";
import { CategoryImage } from "@/components/create/CategoryImage";
import { showcasePairs } from "@/content/media";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { JEWELLERY_CATEGORIES, PHOTO_FORMATS, PHOTO_FORMAT_IDS, type JewelleryCategoryId } from "@/lib/agent/photo-options";
import { PHOTOGRAPHY_STYLES, STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";

/**
 * A looping walkthrough that mirrors the real studio screen by screen:
 * jewellery type → style & size → upload → create & download. Built from real
 * GehnaFrame images, so it stays crisp, light and in step with the product.
 */

const PAIR = showcasePairs.jhumkaRoyal;
const CHOSEN_TYPE: JewelleryCategoryId = "earrings";
const CHOSEN_STYLE: StyleId = "royal_rajasthan";
const DEMO_TYPES: JewelleryCategoryId[] = ["necklace", "earrings", "ring", "bangles", "pendant", "maang_tikka"];

const SCENES = [
  { title: "Jewellery type", caption: "Choose what you're photographing: earrings, necklace, ring and more.", ms: 3400 },
  { title: "Style & size", caption: "Pick a photography style and the photo size you need.", ms: 3800 },
  { title: "Upload", caption: "Upload one clear phone photo of your piece.", ms: 3200 },
  { title: "Create", caption: "GehnaFrame creates your photoshoot. Compare and download.", ms: 5200 },
] as const;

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
    }, SCENES[scene].ms);
    return () => window.clearTimeout(id);
  }, [autoplay, scene, tick]);

  const goTo = useCallback((i: number) => {
    setScene(i);
    setTick((t) => t + 1);
  }, []);

  return (
    <div className={`demo-root ${className}`}>
      <div ref={frame} className="overflow-hidden border border-obsidian/15 bg-white shadow-[0_40px_80px_-40px_rgba(23,22,19,0.55)]">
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

        <div className="flex aspect-[16/11] bg-ivory sm:aspect-[16/10]" role="img" aria-label={`Step ${scene + 1} of 4: ${SCENES[scene].caption}`}>
          <MiniSidebar />
          <div aria-hidden className="flex min-w-0 flex-1 flex-col px-4 pt-3.5 pb-4 sm:px-6 sm:pt-5">
            {/* Studio header: progress, step, credits */}
            <div className="grid grid-cols-4 gap-1.5">
              {SCENES.map((s, i) => (
                <span key={s.title} className={`h-[3px] transition-colors duration-500 ${i <= scene ? (i === scene ? "bg-champagne-deep" : "bg-obsidian") : "bg-obsidian/10"}`} />
              ))}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <span className={`flex items-center gap-1 rounded-full border border-obsidian/15 px-2 py-0.5 text-[0.55rem] font-medium tracking-[0.1em] uppercase sm:text-[0.6rem] ${scene === 0 ? "opacity-0" : ""}`}>
                <ChevronLeft className="size-2.5" /> Back
              </span>
              <span className="truncate text-[0.55rem] font-medium tracking-[0.14em] text-ink-muted uppercase sm:text-[0.6rem]">
                Step {scene + 1} of 4: {SCENES[scene].title}
              </span>
              <span className="ml-auto hidden items-center gap-1 rounded-full border border-obsidian/15 bg-white px-2 py-0.5 text-[0.6rem] sm:flex">
                <Coins className="size-2.5 text-champagne-deep" /> 12 credits
              </span>
            </div>

            <div className="relative mt-3 flex-1">
              <SceneType active={scene === 0} k={tick} />
              <SceneStyle active={scene === 1} k={tick} />
              <SceneUpload active={scene === 2} k={tick} />
              <SceneCreate active={scene === 3} k={tick} />
            </div>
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
          {playing && !reduce ? <PauseIcon /> : <PlayIcon />}
        </button>
        <ol className="grid flex-1 grid-cols-4 gap-2">
          {SCENES.map((s, i) => (
            <li key={s.title}>
              <button type="button" onClick={() => goTo(i)} aria-current={i === scene ? "step" : undefined} className="group w-full text-left">
                <span className="relative block h-0.5 overflow-hidden bg-obsidian/12">
                  <span
                    key={`${i}-${tick}-${autoplay}`}
                    className={`absolute inset-y-0 left-0 bg-champagne-deep ${
                      i < scene ? "w-full" : i === scene ? (autoplay ? "animate-[demo-progress_linear_forwards]" : "w-full") : "w-0"
                    }`}
                    style={i === scene && autoplay ? { animationDuration: `${s.ms}ms` } : undefined}
                  />
                </span>
                <span
                  className={`mt-2 block truncate text-[0.7rem] font-medium tracking-[0.08em] uppercase sm:text-xs ${
                    i === scene ? "text-obsidian" : "text-ink-muted group-hover:text-obsidian"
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
        {SCENES[scene].caption}
      </p>
    </div>
  );
}

function PauseIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

/** The studio sidebar, shrunk. Hidden on narrow screens like the real one. */
function MiniSidebar() {
  const items = [
    { icon: LayoutGrid, label: "Dashboard" },
    { icon: WandSparkles, label: "Create photo", active: true },
    { icon: Images, label: "My photos" },
    { icon: Coins, label: "Plans & credits" },
  ];
  return (
    <div aria-hidden className="hidden w-[22%] shrink-0 flex-col border-r border-obsidian/10 bg-white py-4 md:flex">
      <p className="px-3.5 font-display text-sm leading-none">
        गहना <span className="text-champagne-deep">फ्रेम</span>
      </p>
      <p className="mt-1 px-3.5 text-[0.45rem] tracking-[0.2em] text-ink-muted uppercase">Jewellery studio</p>
      <ul className="mt-4 space-y-0.5">
        {items.map(({ icon: Icon, label, active }) => (
          <li
            key={label}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-[0.5rem] tracking-[0.12em] uppercase ${active ? "bg-obsidian text-ivory" : "text-ink-muted"}`}
          >
            <Icon className="size-2.5" strokeWidth={1.75} />
            {label}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-2 border-t border-obsidian/10 px-3.5 pt-3">
        <span className="grid size-5 place-items-center rounded-full bg-obsidian text-[0.5rem] text-ivory">P</span>
        <span className="text-[0.55rem]">Priya&rsquo;s Jewels</span>
      </div>
    </div>
  );
}

function Layer({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] ${
        active ? "opacity-100" : "pointer-events-none translate-y-1 opacity-0"
      }`}
    >
      {children}
    </div>
  );
}

function Title({ children }: { children: ReactNode }) {
  return <p className="font-display text-base leading-tight sm:text-xl">{children}</p>;
}

function Cursor({ active, k, delay = 0 }: { active: boolean; k: number; delay?: number }) {
  return (
    <MousePointer2
      key={active ? `cur-${k}` : "cur"}
      className={`pointer-events-none absolute -right-1.5 -bottom-1.5 z-10 size-4 fill-white text-obsidian drop-shadow sm:size-5 ${
        active ? "animate-[demo-cursor_1800ms_var(--ease-luxe)_both]" : "opacity-0"
      }`}
      style={active ? { animationDelay: `${delay}ms` } : undefined}
    />
  );
}

function SceneType({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <Title>What are you photographing?</Title>
      <div className="mt-2.5 grid flex-1 grid-cols-3 grid-rows-2 gap-1.5 sm:gap-2.5">
        {DEMO_TYPES.map((id, i) => {
          const chosen = id === CHOSEN_TYPE;
          return (
            <div
              key={active ? `${id}-${k}` : id}
              className={`relative ${active ? "animate-[demo-fade_500ms_both]" : ""}`}
              style={active ? { animationDelay: `${i * 70}ms` } : undefined}
            >
              <div
                key={active ? `sel-${k}` : "sel"}
                className={`group relative h-full overflow-hidden bg-cream ${chosen && active ? "animate-[demo-select_2200ms_both]" : ""}`}
              >
                <CategoryImage id={id} sizes="(min-width: 1024px) 14vw, 30vw" />
                <span className="absolute inset-0 bg-gradient-to-t from-obsidian/75 via-transparent to-transparent" />
                <span className="absolute bottom-1 left-1.5 font-display text-[0.65rem] text-ivory sm:bottom-1.5 sm:left-2 sm:text-sm">
                  {JEWELLERY_CATEGORIES[id].label}
                </span>
                {chosen ? <Tick active={active} k={k} delay={1200} /> : null}
              </div>
              {chosen ? <Cursor active={active} k={k} /> : null}
            </div>
          );
        })}
      </div>
    </Layer>
  );
}

function Tick({ active, k, delay }: { active: boolean; k: number; delay: number }) {
  return (
    <span
      key={active ? `t-${k}` : "t"}
      className={`absolute top-1 right-1 grid size-4 place-items-center rounded-full bg-ivory text-obsidian sm:size-5 ${
        active ? "animate-[demo-pop_350ms_both]" : "opacity-0"
      }`}
      style={active ? { animationDelay: `${delay}ms` } : undefined}
    >
      <Check className="size-2.5 sm:size-3" strokeWidth={2.5} />
    </span>
  );
}

function SceneStyle({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <Title>Style &amp; size</Title>
      <p className="mt-2 text-[0.5rem] tracking-[0.16em] text-ink-muted uppercase sm:text-[0.6rem]">Photo style</p>
      <div className="mt-1.5 grid grid-cols-6 gap-1 sm:gap-1.5">
        {STYLE_IDS.map((id, i) => {
          const chosen = id === CHOSEN_STYLE;
          return (
            <div
              key={active ? `${id}-${k}` : id}
              className={`relative ${active ? "animate-[demo-fade_500ms_both]" : ""}`}
              style={active ? { animationDelay: `${i * 60}ms` } : undefined}
            >
              <div
                key={active ? `sel-${k}` : "sel"}
                className={`relative aspect-[4/5] overflow-hidden ${chosen && active ? "animate-[demo-select_1800ms_both]" : ""}`}
              >
                <Image src={STYLE_PREVIEWS[id].image} alt="" fill sizes="(min-width: 1024px) 8vw, 15vw" className="object-cover" />
                <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-obsidian/85 to-transparent px-1 pt-3 pb-0.5 text-[0.4rem] text-ivory sm:text-[0.55rem]">
                  {PHOTOGRAPHY_STYLES[id].name}
                </span>
                {chosen ? <Tick active={active} k={k} delay={1000} /> : null}
              </div>
              {chosen ? <Cursor active={active} k={k} /> : null}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[0.5rem] tracking-[0.16em] text-ink-muted uppercase sm:text-[0.6rem]">Photo size</p>
      <div className="mt-1.5 grid flex-1 grid-cols-4 gap-1 sm:gap-1.5">
        {PHOTO_FORMAT_IDS.map((id, i) => {
          const f = PHOTO_FORMATS[id];
          const [w, h] = f.aspectRatio.split(":").map(Number);
          const chosen = id === "catalogue";
          return (
            <div
              key={active ? `${id}-${k}` : id}
              className={`flex flex-col items-center justify-center gap-1 border bg-white p-1 ${chosen ? "border-obsidian" : "border-obsidian/12"} ${
                active ? "animate-[demo-fade_500ms_both]" : ""
              }`}
              style={active ? { animationDelay: `${700 + i * 80}ms` } : undefined}
            >
              <span className="relative block overflow-hidden" style={w > h ? { width: "62%", aspectRatio: `${w} / ${h}` } : { height: w === h ? "42%" : "56%", aspectRatio: `${w} / ${h}` }}>
                <Image src={STYLE_PREVIEWS[CHOSEN_STYLE].image} alt="" fill sizes="80px" className="object-cover" />
              </span>
              <span className="truncate text-[0.45rem] font-medium sm:text-[0.6rem]">
                {f.label} · {f.aspectRatio}
              </span>
            </div>
          );
        })}
      </div>
    </Layer>
  );
}

function SceneUpload({ active, k }: { active: boolean; k: number }) {
  return (
    <Layer active={active}>
      <Title>Upload your photo</Title>
      <div className="mt-2.5 flex flex-1 items-center justify-center gap-4 border border-dashed border-champagne-deep/50 bg-white/70 p-3 sm:gap-8">
        <div key={active ? `u-${k}` : "u"} className={`relative h-[82%] ${active ? "animate-[demo-rise_900ms_var(--ease-luxe)_both]" : ""}`}>
          <div className="relative aspect-[4/5] h-full overflow-hidden border-4 border-white bg-white shadow-xl">
            <Image src={PAIR.before.src} alt="" fill sizes="(min-width: 1024px) 14vw, 30vw" className="object-cover" />
          </div>
        </div>
        <div className="w-[38%] text-left">
          <Upload className="size-4 text-champagne-deep sm:size-5" strokeWidth={1.5} />
          <p className="mt-1.5 font-display text-xs sm:text-base">earrings-photo.jpg</p>
          <div className="mt-2 h-1 overflow-hidden bg-obsidian/10">
            <span key={active ? `p-${k}` : "p"} className={`block h-full bg-champagne-deep ${active ? "animate-[demo-progress_1600ms_400ms_ease-out_both]" : "w-0"}`} />
          </div>
          <p
            key={active ? `ok-${k}` : "ok"}
            className={`mt-2 flex items-center gap-1 text-[0.5rem] text-[#2f5d3a] sm:text-xs ${active ? "animate-[demo-fade_400ms_2000ms_both]" : "opacity-0"}`}
          >
            <Check className="size-3" strokeWidth={2.5} /> Looks good: clear and well lit
          </p>
        </div>
      </div>
    </Layer>
  );
}

function SceneCreate({ active, k }: { active: boolean; k: number }) {
  const rows = [
    ["Jewellery", JEWELLERY_CATEGORIES[CHOSEN_TYPE].label],
    ["Style", PHOTOGRAPHY_STYLES[CHOSEN_STYLE].name],
    ["Size", `${PHOTO_FORMATS.catalogue.label} (${PHOTO_FORMATS.catalogue.aspectRatio})`],
    ["Cost", "1 credit"],
  ];
  return (
    <Layer active={active}>
      <Title>Review &amp; create</Title>
      <div className="mt-2.5 flex min-h-0 flex-1 gap-3 sm:gap-5">
        <dl className="hidden w-[38%] flex-col justify-center text-[0.55rem] sm:flex sm:text-xs">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-2 border-b border-obsidian/10 py-1.5">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="truncate font-medium">{value}</dd>
            </div>
          ))}
          <span
            key={active ? `d-${k}` : "d"}
            className={`mt-3 flex items-center justify-center gap-1.5 bg-obsidian py-1.5 text-ivory ${active ? "animate-[demo-pop_400ms_3000ms_both]" : "opacity-0"}`}
          >
            <Download className="size-3" /> Download
          </span>
        </dl>
        <div className="relative mx-auto aspect-[4/5] h-full overflow-hidden bg-obsidian shadow-xl">
          <Image src={PAIR.after.src} alt="" fill sizes="(min-width: 1024px) 20vw, 40vw" className="scale-105 object-cover opacity-40 blur-md" />
          <span
            className={`absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(180,154,105,0.45)_50%,transparent_70%)] bg-[length:250%_100%] ${
              active ? "animate-[demo-shimmer_1600ms_linear_infinite]" : ""
            }`}
          />
          <span className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-1.5 text-[0.55rem] text-champagne sm:text-xs">
              <Sparkles className="size-3.5" strokeWidth={1.5} /> Creating…
            </span>
          </span>
          <div key={active ? `r-${k}` : "r"} className={`absolute inset-0 ${active ? "animate-[demo-wipe_1100ms_1700ms_var(--ease-luxe)_both]" : "opacity-0"}`}>
            <Image src={PAIR.after.src} alt="" fill sizes="(min-width: 1024px) 20vw, 40vw" className="object-cover" />
            <span className="absolute top-1.5 left-1.5 bg-obsidian/80 px-1.5 py-0.5 text-[0.45rem] tracking-[0.12em] text-champagne uppercase sm:text-[0.55rem]">
              Done · {PAIR.style}
            </span>
          </div>
        </div>
      </div>
    </Layer>
  );
}
