import { MARK_BAIL, MARK_BEADS, MARK_DROP } from "./brand-mark-data";

/**
 * The GehnaFrame mark: a graduated bead necklace with a drop pendant.
 * Same geometry as public/brand/gehnaframe-mark-*.svg. Colour comes from `currentColor`.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className} fill="currentColor">
      {MARK_BEADS.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
      <circle cx={MARK_BAIL.cx} cy={MARK_BAIL.cy} r={MARK_BAIL.r} fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d={MARK_DROP} />
    </svg>
  );
}

/** Logo: necklace mark + the name in Hindi (गहना फ्रेम). */
export function Wordmark({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 font-hindi text-[1.6rem] leading-none whitespace-nowrap ${
        tone === "light" ? "text-ivory" : "text-obsidian"
      } ${className}`}
    >
      <BrandMark className={`h-[1.4em] w-[1.4em] shrink-0 ${tone === "light" ? "text-champagne" : "text-obsidian"}`} />
      <span lang="hi">
        गहना <span className={tone === "light" ? "text-champagne" : "text-champagne-deep"}>फ्रेम</span>
        {/* Screen readers and search engines also get the English brand name. */}
        {/* font-sans: otherwise this hidden text downloads the Latin half of the Hindi font. */}
        <span className="sr-only font-sans"> (GehnaFrame)</span>
      </span>
    </span>
  );
}
