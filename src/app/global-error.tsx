"use client";

import { useEffect } from "react";
import { reportBoundaryError } from "@/components/analytics/report-boundary-error";
import { useBrowserLocale } from "@/components/app/useBrowserLocale";
import { LANGUAGE_TAG } from "@/i18n/config";
import { appText } from "@/i18n/messages/app";

/** Last-resort error screen (the root layout itself failed). Reported to PostHog. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportBoundaryError(error, "global"), [error]);
  const locale = useBrowserLocale();
  const t = appText[locale].error;

  return (
    <html lang={LANGUAGE_TAG[locale]}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f6f2ea", color: "#171613" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem", textAlign: "center" }}>
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 500 }}>{t.globalTitle}</h1>
            <p style={{ color: "#6b6358", lineHeight: 1.6 }}>{t.globalBody}</p>
            <button
              type="button"
              onClick={() => retry()}
              style={{ marginTop: "1rem", minHeight: 48, padding: "0 2rem", background: "#171613", color: "#f6f2ea", border: 0, cursor: "pointer" }}
            >
              {t.retry}
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
