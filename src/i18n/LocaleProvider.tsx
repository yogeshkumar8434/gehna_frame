"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { DEFAULT_LOCALE, LANGUAGE_TAG, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "./config";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Save the visitor's language for the signed-in pages (which have no /hi URL). */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
}

/**
 * The page's language for Client Components (`useLocale()`), and keeps
 * <html lang> in step for screen readers. `remember` saves it as the visitor's
 * preference (public pages do this, so the studio opens in the language they
 * were reading).
 */
export function LocaleProvider({ locale, remember = false, children }: { locale: Locale; remember?: boolean; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = LANGUAGE_TAG[locale];
    if (remember) rememberLocale(locale);
  }, [locale, remember]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}
