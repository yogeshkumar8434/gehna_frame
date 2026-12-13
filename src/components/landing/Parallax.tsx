import type { ReactNode } from "react";

/**
 * Very subtle scroll parallax: the inner layer drifts by about 6% while the
 * frame scrolls past. Pure CSS (scroll-driven animation, see .parallax-layer in
 * globals.css): no JavaScript, off on small screens and for reduced motion,
 * and simply static in browsers without scroll-driven animations.
 */
export function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="parallax-layer absolute -inset-y-[6%] inset-x-0">{children}</div>
    </div>
  );
}
