import NextLink from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { buttonVariants } from "@heroui/styles";
import AnimatedContent, { type AnimatedContentProps } from "@/components/reactbits/AnimatedContent";

/* ------------------------------------------------------------------ Reveal */

/**
 * Calm scroll reveal with brand defaults, built on React Bits AnimatedContent
 * (which already honours `prefers-reduced-motion`).
 */
export function Reveal({
  distance = 28,
  duration = 1.1,
  ease = "power3.out",
  threshold = 0.15,
  ...props
}: AnimatedContentProps) {
  return (
    <AnimatedContent
      distance={distance}
      duration={duration}
      ease={ease}
      threshold={threshold}
      {...props}
    />
  );
}

/* ------------------------------------------------------------- CTA links */

type CtaTone = "dark" | "light" | "outline-light" | "outline-dark";

const toneClass: Record<CtaTone, string> = {
  dark: "cta-dark",
  light: "cta-light",
  "outline-light": "cta-outline-light",
  "outline-dark": "cta-outline-dark",
};

type CtaLinkProps = Omit<ComponentProps<typeof NextLink>, "className"> & {
  tone?: CtaTone;
  size?: "md" | "lg";
  fullWidth?: boolean;
  className?: string;
};

/** A link styled as a HeroUI button (HeroUI v3 pattern: buttonVariants on NextLink). */
export function CtaLink({
  tone = "dark",
  size = "lg",
  fullWidth,
  className = "",
  ...props
}: CtaLinkProps) {
  return (
    <NextLink
      {...props}
      className={[
        buttonVariants({ variant: "primary", size, fullWidth }),
        toneClass[tone],
        size === "lg" ? "min-h-12 px-7 text-[0.9375rem]" : "min-h-11 px-5 text-sm",
        "font-medium",
        className,
      ].join(" ")}
    />
  );
}

/* --------------------------------------------------------- Section header */

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "light",
  id,
  className = "",
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  tone?: "light" | "dark";
  /** id for the <h2>, so the section can use aria-labelledby. */
  id: string;
  className?: string;
}) {
  const centered = align === "center";
  return (
    <Reveal className={`${centered ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      <p
        className={`eyebrow flex items-center gap-3 ${centered ? "justify-center" : ""} ${
          tone === "dark" ? "text-champagne" : "text-champagne-deep"
        }`}
      >
        <span aria-hidden className="h-px w-8 bg-champagne" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className={`mt-5 font-display text-display-lg font-medium tracking-[-0.01em] text-balance ${
          tone === "dark" ? "text-ivory" : "text-obsidian"
        }`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`mt-6 text-base leading-relaxed text-pretty sm:text-lg ${
            centered ? "mx-auto" : ""
          } max-w-2xl ${tone === "dark" ? "text-taupe" : "text-ink-muted"}`}
        >
          {description}
        </p>
      ) : null}
    </Reveal>
  );
}

/* --------------------------------------------------------------- Layout */

export function Container({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`mx-auto w-full max-w-[90rem] px-5 sm:px-8 lg:px-12 xl:px-16 ${className}`}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ Wordmark */

// Brand mark + Hindi logo name.
export { BrandMark, Wordmark } from "./Brand";

/* ---------------------------------------------------- Provenance caption */

export function OutputCaption({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <p
      className={`flex items-center gap-2 text-[0.6875rem] font-medium tracking-[0.14em] uppercase ${
        tone === "dark" ? "text-taupe" : "text-ink-muted"
      }`}
    >
      <span aria-hidden className="inline-block size-1.5 rotate-45 bg-champagne" />
      {children}
    </p>
  );
}
