import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./config";

/**
 * The visitor's saved language, for signed-in and sign-in pages (which follow
 * the preference instead of a /hi URL). Reads a cookie, so the caller renders
 * per request: call it inside a dynamic (Suspense) part of the page.
 */
export async function getPreferredLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
