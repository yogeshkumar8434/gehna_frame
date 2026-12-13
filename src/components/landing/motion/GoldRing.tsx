/**
 * A gold solitaire ring drawn in SVG that slowly turns and catches the light.
 * Decorative only (aria-hidden). About 2 KB, no JavaScript and no 3D library,
 * so it costs nothing on phones; the turn stops for reduced motion.
 */
export function GoldRing({ className = "", size = 160 }: { className?: string; size?: number }) {
  return (
    <span aria-hidden className={`gold-ring pointer-events-none inline-block ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" className="gold-ring-turn h-full w-full overflow-visible">
        <defs>
          <linearGradient id="gr-band" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7a5a26" />
            <stop offset="0.35" stopColor="#e9cf8f" />
            <stop offset="0.55" stopColor="#b48a45" />
            <stop offset="0.8" stopColor="#f4e2b0" />
            <stop offset="1" stopColor="#6e5021" />
          </linearGradient>
          <linearGradient id="gr-sheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="gr-stone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#dfe9f2" />
            <stop offset="1" stopColor="#a9bccc" />
          </linearGradient>
          <mask id="gr-band-mask">
            <ellipse cx="100" cy="122" rx="62" ry="62" fill="none" stroke="#fff" strokeWidth="13" />
          </mask>
        </defs>
        <ellipse cx="100" cy="190" rx="58" ry="6" fill="#000" opacity="0.18" className="gold-ring-shadow" />
        {/* Band */}
        <ellipse cx="100" cy="122" rx="62" ry="62" fill="none" stroke="url(#gr-band)" strokeWidth="13" />
        {/* Moving light on the band */}
        <g mask="url(#gr-band-mask)">
          <rect className="gold-ring-sheen" x="-60" y="40" width="50" height="170" fill="url(#gr-sheen)" transform="rotate(20 100 120)" />
        </g>
        {/* Setting (prongs) */}
        <path d="M84 66 L90 48 M116 66 L110 48 M100 64 V46" stroke="url(#gr-band)" strokeWidth="4" strokeLinecap="round" />
        <path d="M80 66 Q100 76 120 66 L114 58 Q100 64 86 58 Z" fill="url(#gr-band)" />
        {/* Diamond */}
        <g className="gold-ring-stone">
          <path d="M76 36 L88 22 H112 L124 36 L100 62 Z" fill="url(#gr-stone)" stroke="#8aa0b3" strokeWidth="0.8" />
          <path d="M76 36 H124 M88 22 L94 36 L100 62 M112 22 L106 36 L100 62 M94 36 L100 22 L106 36" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.8" />
        </g>
        <path className="sparkle" style={{ transformOrigin: "122px 22px" }} d="M122 12c.4 4 3.6 7.6 8 8-4.4.4-7.6 4-8 8-.4-4-3.6-7.6-8-8 4.4-.4 7.6-4 8-8Z" fill="#fff" />
      </svg>
    </span>
  );
}
