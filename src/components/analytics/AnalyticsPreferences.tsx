"use client";

import { useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { useLocale } from "@/i18n/LocaleProvider";
import { commonText } from "@/i18n/messages/common";
import { onPostHogChange, postHogStatus } from "@/lib/posthog/browser";
import { analyticsEnabled, setAnalyticsEnabled } from "@/lib/posthog/consent";

type State = "loading" | "unavailable" | "on" | "off";

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  const stop = onPostHogChange(listener); // PostHog loads in the background after the page is ready
  return () => {
    listeners.delete(listener);
    stop();
  };
}
function snapshot(): State {
  const status = postHogStatus();
  if (status === "loading") return "loading";
  if (status === "off") return "unavailable";
  return analyticsEnabled() ? "on" : "off";
}

/** On/off switch for product analytics, session replay and heatmaps in this browser (shown on /privacy). */
export function AnalyticsPreferences() {
  const state = useSyncExternalStore(subscribe, snapshot, (): State => "loading");
  const t = commonText[useLocale()].analytics;

  if (state === "loading") return null;
  if (state === "unavailable") {
    return <p className="text-sm text-ink-muted">{t.unavailable}</p>;
  }

  const on = state === "on";
  function toggle() {
    if (on) track("analytics_preference_changed", { enabled: false });
    setAnalyticsEnabled(!on);
    if (!on) track("analytics_preference_changed", { enabled: true });
    for (const listener of listeners) listener();
  }

  return (
    <div className="not-prose mt-4 flex flex-wrap items-center justify-between gap-4 border border-obsidian/12 bg-white p-4">
      <p className="text-sm" role="status">
        <strong className="font-medium">{t.label}</strong> {on ? t.on : t.off}
      </p>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        className="min-h-11 border border-obsidian px-5 text-sm font-medium transition-colors hover:bg-obsidian hover:text-ivory"
      >
        {on ? t.turnOff : t.turnOn}
      </button>
    </div>
  );
}
