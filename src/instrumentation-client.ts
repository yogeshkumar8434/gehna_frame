/**
 * Browser analytics, error tracking, session replay and heatmaps (PostHog).
 * Off unless NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is set; off in development
 * unless NEXT_PUBLIC_POSTHOG_DEV=true; only on the live hostnames. See
 * POSTHOG_SETUP.md.
 *
 * Performance: this file runs before hydration but only does cheap setup.
 * posthog-js itself (~130 KB gzipped) is imported dynamically once the page
 * is idle, so phones paint and hydrate first. Events, identify calls and
 * errors from before it loads are queued (src/lib/posthog/browser.ts).
 */
import type { CaptureResult, PostHog } from "posthog-js";
import { markPostHogLoading, markPostHogOff, setPostHog, withPostHog } from "@/lib/posthog/browser";
import {
  APP_VERSION,
  appEnvironment,
  POSTHOG_DEV,
  POSTHOG_HOST,
  POSTHOG_TOKEN,
  POSTHOG_UI_HOST,
  posthogConfigured,
  sanitizeProperties,
  sanitizeUrl,
  TRACKED_HOSTNAMES,
  HEATMAP_EXCLUDED_PREFIXES,
} from "@/lib/posthog/config";
import { browserPrivacySignal } from "@/lib/posthog/consent";

function pathOf(properties: Record<string, unknown>): string {
  const pathname = properties.$pathname;
  if (typeof pathname === "string") return pathname;
  try {
    return new URL(String(properties.$current_url ?? location.href)).pathname;
  } catch {
    return location.pathname;
  }
}

const recentExceptions = new Map<string, number>();

/** Last line of defence before anything leaves the browser. */
function beforeSend(result: CaptureResult | null): CaptureResult | null {
  if (!result) return null;
  const properties = result.properties ?? {};
  const path = pathOf(properties);

  // Admin pages: no click/heatmap data (they show other people's details).
  if (
    HEATMAP_EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix)) &&
    (result.event === "$autocapture" || result.event === "$$heatmap" || result.event === "$rageclick" || result.event === "$dead_click")
  ) {
    return null;
  }

  // One report per identical exception within 10 s (an error boundary and the
  // global handler can both see the same error).
  if (result.event === "$exception") {
    const list = properties.$exception_list as { type?: string; value?: string }[] | undefined;
    const key = `${list?.[0]?.type}:${list?.[0]?.value}:${path}`;
    const now = Date.now();
    const seen = recentExceptions.get(key);
    if (seen && now - seen < 10_000) return null;
    recentExceptions.set(key, now);
    if (recentExceptions.size > 50) recentExceptions.clear();
  }

  sanitizeProperties(properties);
  sanitizeProperties(result.$set);
  sanitizeProperties(result.$set_once);
  return result;
}

/** Declarative click tracking: elements rendered with trackAttrs(...). */
function onTrackedClick(event: MouseEvent) {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-track]") : null;
  if (!target) return;
  try {
    const name = target.dataset.track;
    const props = target.dataset.trackProps ? (JSON.parse(target.dataset.trackProps) as Record<string, unknown>) : {};
    if (name) withPostHog((ph) => ph.capture(name, props));
  } catch {
    // ignore malformed attributes
  }
}

function shouldRun(): boolean {
  if (!posthogConfigured()) return false;
  return POSTHOG_DEV || TRACKED_HOSTNAMES.includes(location.hostname);
}

/* Errors that happen before PostHog has loaded are kept and sent once it has. */
const earlyErrors: unknown[] = [];
function onEarlyError(event: ErrorEvent) {
  if (earlyErrors.length < 10) earlyErrors.push(event.error ?? new Error(event.message));
}
function onEarlyRejection(event: PromiseRejectionEvent) {
  if (earlyErrors.length < 10) earlyErrors.push(event.reason);
}
function stopEarlyErrors(ph: PostHog | null) {
  window.removeEventListener("error", onEarlyError);
  window.removeEventListener("unhandledrejection", onEarlyRejection);
  if (ph) for (const error of earlyErrors) ph.captureException(error instanceof Error ? error : new Error(String(error)));
  earlyErrors.length = 0;
}

async function loadPostHog() {
  try {
    const { default: posthog } = await import("posthog-js");
    posthog.init(POSTHOG_TOKEN, {
      api_host: POSTHOG_HOST,
      ui_host: POSTHOG_UI_HOST,
      // Recommended defaults: SPA pageviews on history changes (one $pageview per
      // route, no manual tracking needed), pageleave, and more.
      defaults: "2026-08-30",
      // Person profiles only for signed-in users (cheaper, more private).
      person_profiles: "identified_only",
      // Errors: window.onerror + unhandled promise rejections.
      capture_exceptions: true,
      // Web Vitals (LCP, CLS, INP, FCP — read from the browser's buffered
      // performance entries, so loading late loses nothing) and network timing.
      capture_performance: { web_vitals: true, network_timing: true },
      // Click maps, scroll maps, rage and dead clicks.
      enable_heatmaps: true,
      capture_dead_clicks: true,
      // Never record what people type; hide marked private text and media.
      session_recording: {
        maskAllInputs: true,
        maskInputOptions: { password: true, email: true, tel: true, text: true, textarea: true, search: true },
        maskTextSelector: "[data-private]",
        blockSelector: "[data-private-media]",
        recordHeaders: false,
        recordBody: false,
        maskCapturedNetworkRequestFn: (request) => ({ ...request, name: sanitizeUrl(request.name) }),
      },
      // GPC / Do Not Track: start opted out; the visitor can opt in at /privacy.
      opt_out_capturing_by_default: browserPrivacySignal(),
      before_send: beforeSend,
      loaded: (ph) => {
        ph.register({ app_version: APP_VERSION, app_environment: appEnvironment() });
        stopEarlyErrors(posthog);
        setPostHog(posthog);
      },
    });
  } catch {
    // Blocked by an ad blocker, offline, etc. Analytics must never break the app.
    stopEarlyErrors(null);
    markPostHogOff();
  }
}

try {
  if (shouldRun()) {
    markPostHogLoading();
    window.addEventListener("error", onEarlyError);
    window.addEventListener("unhandledrejection", onEarlyRejection);
    document.addEventListener("click", onTrackedClick, { capture: true, passive: true });

    // Load when the browser is idle (after first paint and hydration), at most ~3 s later.
    const whenIdle = (fn: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500); // Safari < 18 has no requestIdleCallback
    const schedule = () => whenIdle(() => void loadPostHog());
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule, { once: true });
    else schedule();
  }
} catch {
  // Analytics must never stop the app from starting.
}
