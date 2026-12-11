import { loadedPostHog } from "./browser";

/**
 * Analytics consent. Visitors can switch analytics (including session replay
 * and heatmaps) off and on at /privacy; the choice is stored by PostHog in
 * this browser. Do Not Track and Global Privacy Control are respected: with
 * either set, nothing is captured unless the visitor opts back in.
 */

export function analyticsAvailable(): boolean {
  return loadedPostHog() !== null;
}

export function analyticsEnabled(): boolean {
  const ph = loadedPostHog();
  return ph !== null && !ph.has_opted_out_capturing();
}

export function setAnalyticsEnabled(enabled: boolean): void {
  const ph = loadedPostHog();
  if (!ph) return;
  if (enabled) {
    ph.opt_in_capturing();
  } else {
    ph.opt_out_capturing();
    ph.stopSessionRecording();
  }
}

/** True when the browser signals Global Privacy Control or Do Not Track. */
export function browserPrivacySignal(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const dnt = nav.doNotTrack ?? nav.msDoNotTrack ?? (window as Window & { doNotTrack?: string }).doNotTrack;
  return nav.globalPrivacyControl === true || dnt === "1" || dnt === "yes";
}
