"use client";

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

export type RevealProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  children?: ReactNode;
  /** Render as a span (block-level) inside headings, where a div is not allowed. */
  as?: "div" | "span";
  /** How far (px) the content rises while fading in. */
  distance?: number;
  /** Seconds. */
  duration?: number;
  /** Seconds before the animation starts. */
  delay?: number;
  /** Seconds between children (each direct child animates in turn). */
  stagger?: number;
  /** Fraction of the element that must be on screen before it animates. */
  threshold?: number;
};

/**
 * Calm scroll reveal (fade + rise), without an animation library.
 *
 * Content is visible from the first paint: the server HTML has no hidden
 * state, so slow phones never wait for JavaScript to see a section. After
 * hydration, only sections still BELOW the viewport are armed (hidden) and
 * then revealed as they scroll in. Honours prefers-reduced-motion.
 */
export function Reveal({
  children,
  distance = 28,
  duration = 1.1,
  delay = 0,
  stagger = 0,
  threshold = 0.15,
  className = "",
  style,
  as: Tag = "div",
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen (or above it): leave it exactly as rendered.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    if (stagger > 0) Array.from(el.children).forEach((child, i) => (child as HTMLElement).style.setProperty("--reveal-i", String(i)));
    el.dataset.reveal = "armed";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.dataset.reveal = "in";
        observer.disconnect();
      },
      { threshold, rootMargin: "0px 0px -5% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [stagger, threshold]);

  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement & HTMLSpanElement>}
      data-reveal-stagger={stagger > 0 ? "" : undefined}
      className={Tag === "span" ? `block ${className}` : className}
      style={
        {
          "--reveal-distance": `${distance}px`,
          "--reveal-duration": `${duration}s`,
          "--reveal-delay": `${delay}s`,
          "--reveal-stagger": `${stagger}s`,
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      {children}
    </Tag>
  );
}
