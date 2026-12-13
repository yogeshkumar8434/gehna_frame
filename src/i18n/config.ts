/**
 * Languages. Client-safe (no server imports).
 *
 * Public marketing pages exist in both languages at separate URLs so search
 * engines index each one: English at /how-it-works, Hindi at /hi/how-it-works.
 * Both render the SAME page component with different text.
 *
 * Signed-in pages (dashboard, studio, billing, …) and sign-in pages are not
 * indexed, so they keep one URL and follow the visitor's saved language
 * (LOCALE_COOKIE), switching in place.
 */
export const LOCALES = ["en", "hi"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the visitor's language (functional preference, not tracking). */
export const LOCALE_COOKIE = "gf_lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** BCP 47 tags for <html lang>, hreflang and Open Graph. */
export const LANGUAGE_TAG: Record<Locale, string> = { en: "en-IN", hi: "hi-IN" };
export const OG_LOCALE: Record<Locale, string> = { en: "en_IN", hi: "hi_IN" };

/** Name of each language, written in that language (for the switch). */
export const LANGUAGE_NAME: Record<Locale, string> = { en: "English", hi: "हिंदी" };

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "hi";
}

/** Public pages that have a Hindi version under /hi. */
const LOCALIZED_ROUTES: RegExp[] = [
  /^\/$/,
  /^\/how-it-works$/,
  /^\/contact$/,
  /^\/custom-order$/,
  /^\/privacy$/,
  /^\/refund-policy$/,
  /^\/pricing$/,
  /^\/ai-jewellery-photoshoot(\/[a-z0-9-]+)?$/,
];

/** "/hi/contact" -> { locale: "hi", path: "/contact" }; "/contact" -> { locale: "en", path: "/contact" }. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  if (pathname === "/hi") return { locale: "hi", path: "/" };
  if (pathname.startsWith("/hi/")) return { locale: "hi", path: pathname.slice(3) };
  return { locale: "en", path: pathname || "/" };
}

/** True when `path` (without /hi) is a public page that exists in both languages. */
export function hasLocalizedRoute(path: string): boolean {
  const bare = path.split(/[?#]/)[0] || "/";
  return LOCALIZED_ROUTES.some((route) => route.test(bare));
}

/**
 * The URL of `href` in `locale`. Only public pages with a Hindi version get
 * the /hi prefix; app pages, API routes and external links are unchanged.
 *   localizedHref("/how-it-works#faq", "hi") -> "/hi/how-it-works#faq"
 *   localizedHref("/#pricing", "hi")         -> "/hi#pricing"
 *   localizedHref("/billing", "hi")          -> "/billing"
 */
export function localizedHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const { path: base } = splitLocale(href.split(/[?#]/)[0] || "/");
  const rest = href.slice((href.split(/[?#]/)[0] || "").length);
  if (!hasLocalizedRoute(base)) return href;
  if (locale === "en") return `${base}${rest}`;
  return `${base === "/" ? "/hi" : `/hi${base}`}${rest}`;
}

/** metadata.alternates for a public page that exists in both languages. */
export function languageAlternates(path: string, locale: Locale) {
  return {
    canonical: localizedHref(path, locale),
    languages: { "en-IN": localizedHref(path, "en"), "hi-IN": localizedHref(path, "hi"), "x-default": localizedHref(path, "en") },
  };
}
