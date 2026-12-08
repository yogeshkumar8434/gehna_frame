"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Very subtle scroll parallax: the inner layer drifts by `amount` percent while
 * the frame scrolls past. Disabled for reduced motion and on small screens.
 */
export function Parallax({
  children,
  amount = 6,
  className = "",
}: {
  children: ReactNode;
  amount?: number;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
        gsap.fromTo(
          layer.current,
          { yPercent: -amount / 2 },
          {
            yPercent: amount / 2,
            ease: "none",
            scrollTrigger: { trigger: frame.current, start: "top bottom", end: "bottom top", scrub: 0.6 },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: frame, dependencies: [amount] },
  );

  return (
    <div ref={frame} className={`relative overflow-hidden ${className}`}>
      <div ref={layer} className="absolute -inset-y-[6%] inset-x-0 will-change-transform">
        {children}
      </div>
    </div>
  );
}
