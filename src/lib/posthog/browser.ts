import type { PostHog } from "posthog-js";

/**
 * The browser PostHog instance, loaded lazily.
 *
 * posthog-js is ~130 KB (gzipped) of JavaScript. It is imported dynamically by
 * src/instrumentation-client.ts once the page is idle, so it never competes
 * with the first paint and hydration on slow phones. Code that wants to talk
 * to PostHog goes through this module (never `import posthog from "posthog-js"`,
 * which would pull the library back into the main bundle):
 *
 * - `withPostHog(fn)` runs `fn` now if PostHog is ready, otherwise queues it
 *   until it is (and drops it if analytics is off for this page);
 * - `loadedPostHog()` returns the instance or null;
 * - `postHogStatus()` / `onPostHogChange()` let UI react to loading.
 */

type Status = "off" | "loading" | "ready";

let instance: PostHog | null = null;
let status: Status = "off";
let queue: ((ph: PostHog) => void)[] = [];
const listeners = new Set<() => void>();

const MAX_QUEUE = 100;

function run(fn: (ph: PostHog) => void, ph: PostHog) {
  try {
    fn(ph);
  } catch {
    // Analytics must never break the app.
  }
}

function notify() {
  for (const listener of listeners) listener();
}

export function postHogStatus(): Status {
  return status;
}

export function loadedPostHog(): PostHog | null {
  return instance;
}

/** Run `fn` with PostHog as soon as it is ready. No-op when analytics is off. */
export function withPostHog(fn: (ph: PostHog) => void): void {
  if (instance) return run(fn, instance);
  if (status === "loading" && queue.length < MAX_QUEUE) queue.push(fn);
}

/** Subscribe to loading changes (for useSyncExternalStore). Returns an unsubscribe function. */
export function onPostHogChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/* ------------------------------------------- used by src/instrumentation-client.ts */

export function markPostHogLoading(): void {
  status = "loading";
  notify();
}

export function setPostHog(ph: PostHog): void {
  instance = ph;
  status = "ready";
  const pending = queue;
  queue = [];
  for (const fn of pending) run(fn, ph);
  notify();
}

export function markPostHogOff(): void {
  instance = null;
  status = "off";
  queue = [];
  notify();
}
