"use client";

import NextLink from "next/link";
import { useEffect } from "react";
import { reportBoundaryError } from "@/components/analytics/report-boundary-error";

/** Shown when a page fails to render. The error is reported to PostHog. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportBoundaryError(error, "segment"), [error]);

  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-ivory px-6 py-32 text-center text-obsidian">
      <div className="max-w-md">
        <p className="eyebrow text-champagne-deep">Something went wrong</p>
        <h1 className="mt-4 font-display text-4xl font-medium">We couldn&rsquo;t load this page.</h1>
        <p className="mt-4 leading-relaxed text-ink-muted">Please try again. If it keeps happening, write to us and we&rsquo;ll fix it.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button type="button" onClick={() => retry()} className="min-h-12 bg-obsidian px-8 font-medium text-ivory hover:bg-obsidian-soft">
            Try again
          </button>
          <NextLink href="/" className="text-sm font-medium underline decoration-champagne underline-offset-4">
            Go to the homepage
          </NextLink>
        </div>
      </div>
    </main>
  );
}
