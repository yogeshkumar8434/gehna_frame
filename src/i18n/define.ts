/**
 * Typed message catalogues. Write the English text, then the Hindi text with
 * exactly the same keys: a missing or extra key is a type error, so a page can
 * never ship half-translated.
 *
 *   export const footerText = defineMessages({
 *     en: { contact: "Contact", copyright: (year: number) => `© ${year} GehnaFrame` },
 *     hi: { contact: "संपर्क",  copyright: (year: number) => `© ${year} GehnaFrame` },
 *   });
 *   footerText[locale].contact
 */
import type { Locale } from "./config";

/** Same shape as T, with literal strings widened so the Hindi side can differ. */
export type Messages<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => R extends string ? string : R
    : T extends readonly (infer U)[]
      ? readonly Messages<U>[]
      : T extends object
        ? { readonly [K in keyof T]: Messages<T[K]> }
        : T;

export function defineMessages<T>(catalogue: { en: T; hi: Messages<T> }): Record<Locale, Messages<T>> {
  return catalogue as Record<Locale, Messages<T>>;
}
