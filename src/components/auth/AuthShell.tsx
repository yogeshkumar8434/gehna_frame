import type { ReactNode } from "react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";

/** Shared frame for sign-in, sign-up and password pages. */
export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  wide = false,
  tabs,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Signed-in pages pass their tab bar here. */
  tabs?: ReactNode;
}) {
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex flex-1 bg-ivory pt-28 pb-20 sm:pt-36 sm:pb-28">
        <div className={`mx-auto w-full px-5 ${wide ? "max-w-3xl" : "max-w-md"}`}>
          {tabs}
          <p className="eyebrow text-champagne-deep">{eyebrow}</p>
          <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">{title}</h1>
          {description ? <div className="mt-4 leading-relaxed text-ink-muted">{description}</div> : null}
          <div className="mt-9 border border-obsidian/10 bg-white p-6 sm:p-8">{children}</div>
        </div>
      </main>
      <Footer anchorBase="/" />
    </>
  );
}
