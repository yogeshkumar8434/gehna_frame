"use client";

import { useState } from "react";
import { loadedPostHog } from "@/lib/posthog/browser";
import { useFeatureFlag } from "@/lib/posthog/use-feature-flag";

type Announcement = { message: string; tone: "info" | "warning" };

/** Read the flag's JSON payload: {"message": "...", "tone": "info" | "warning"}. Anything else is ignored. */
function readAnnouncement(): Announcement | null {
  const raw = loadedPostHog()?.getFeatureFlagPayload("site-announcement") ?? null;
  const data = typeof raw === "string" ? safeParse(raw) : raw;
  if (!data || typeof data !== "object") return null;
  const { message, tone } = data as { message?: unknown; tone?: unknown };
  if (typeof message !== "string" || !message.trim()) return null;
  return { message: message.trim().slice(0, 240), tone: tone === "warning" ? "warning" : "info" };
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Site-wide notice bar controlled by the "site-announcement" PostHog flag
 * (maintenance window, outage, festive offer). Plain text only. Pinned to the
 * bottom of the screen so it never sits under the fixed navbar.
 */
export function SiteAnnouncement() {
  const on = useFeatureFlag("site-announcement");
  const [dismissed, setDismissed] = useState<string | null>(null);
  const announcement = on ? readAnnouncement() : null;
  if (!announcement || dismissed === announcement.message) return null;

  return (
    <div
      role="status"
      className={`fixed inset-x-0 bottom-0 z-50 print:hidden flex items-center justify-center gap-3 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-center text-sm shadow-lg ${
        announcement.tone === "warning" ? "bg-champagne-deep text-ivory" : "bg-obsidian text-ivory"
      }`}
    >
      <p>{announcement.message}</p>
      <button
        type="button"
        onClick={() => setDismissed(announcement.message)}
        aria-label="Dismiss announcement"
        className="flex size-8 shrink-0 items-center justify-center opacity-80 hover:opacity-100"
      >
        ×
      </button>
    </div>
  );
}
