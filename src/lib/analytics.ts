/**
 * Custom events for Umami Cloud (loaded in src/app/layout.tsx in production).
 * A no-op when the script is absent (development, ad blockers, tracking off).
 * Never pass personal data (names, emails, image URLs) as event data.
 */
type UmamiData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: UmamiData) => void };
  }
}

export function trackEvent(event: string, data?: UmamiData): void {
  try {
    window.umami?.track(event, data);
  } catch {
    // Analytics must never break the app.
  }
}
