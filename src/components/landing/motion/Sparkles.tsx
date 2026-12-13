import type { CSSProperties } from "react";

type Spark = { top: string; left: string; size: number; delay: number };

const DEFAULT_SPARKS: Spark[] = [
  { top: "8%", left: "88%", size: 18, delay: 0 },
  { top: "22%", left: "-4%", size: 12, delay: 1.4 },
  { top: "78%", left: "94%", size: 14, delay: 2.6 },
  { top: "92%", left: "10%", size: 10, delay: 3.6 },
];

/**
 * A few four-point "glints" that twinkle around a photograph, like light
 * catching a stone. Pure CSS; hidden for reduced motion and on small phones.
 */
export function Sparkles({ sparks = DEFAULT_SPARKS, className = "" }: { sparks?: Spark[]; className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-0 z-10 hidden sm:block ${className}`}>
      {sparks.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          width={s.size}
          height={s.size}
          className="sparkle absolute text-[#f1dfb0]"
          style={{ top: s.top, left: s.left, "--sparkle-delay": `${s.delay}s` } as CSSProperties}
        >
          <path fill="currentColor" d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
        </svg>
      ))}
    </span>
  );
}
