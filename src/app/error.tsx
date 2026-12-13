"use client";

import NextLink from "next/link";
import { useEffect } from "react";
import { reportBoundaryError } from "@/components/analytics/report-boundary-error";
import { useBrowserLocale } from "@/components/app/useBrowserLocale";
import { LANGUAGE_TAG, localizedHref } from "@/i18n/config";
import { appText } from "@/i18n/messages/app";

/** Shown when a page fails to render. The error is reported to PostHog. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportBoundaryError(error, "segment"), [error]);
  const locale = useBrowserLocale();
  const t = appText[locale].error;

  return (
    <main id="main" lang={LANGUAGE_TAG[locale]} className="flex flex-1 items-center justify-center bg-ivory px-6 py-32 text-center text-obsidian">
      <div className="max-w-md">
        <p className="eyebrow text-champagne-deep">{t.eyebrow}</p>
        <h1 className="mt-4 font-display text-4xl font-medium">{t.title}</h1>
        <p className="mt-4 leading-relaxed text-ink-muted">{t.body}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button type="button" onClick={() => retry()} className="min-h-12 bg-obsidian px-8 font-medium text-ivory hover:bg-obsidian-soft">
            {t.retry}
          </button>
          <NextLink href={localizedHref("/", locale)} className="text-sm font-medium underline decoration-champagne underline-offset-4">
            {t.home}
          </NextLink>
        </div>
      </div>
    </main>
  );
}
