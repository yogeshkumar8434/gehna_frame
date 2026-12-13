"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { isLocale, LOCALE_COOKIE, splitLocale, type Locale } from "@/i18n/config";

function savedLocale(): Locale | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]*)`));
  return match && isLocale(match[1]) ? match[1] : null;
}

const noSubscribe = () => () => {};

/**
 * The page's language for screens rendered above every LocaleProvider (the
 * root error boundaries): /hi pages are Hindi; one-URL pages follow the saved
 * language cookie, which is read only in the browser.
 */
export function useBrowserLocale(): Locale {
  const fromPath = splitLocale(usePathname() || "/").locale;
  const saved = useSyncExternalStore(noSubscribe, savedLocale, () => null);
  return fromPath === "hi" ? "hi" : (saved ?? fromPath);
}
