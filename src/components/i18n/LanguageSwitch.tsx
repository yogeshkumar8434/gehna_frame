"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { Languages } from "lucide-react";
import { hasLocalizedRoute, LANGUAGE_NAME, localizedHref, splitLocale, type Locale } from "@/i18n/config";
import { rememberLocale, useLocale } from "@/i18n/LocaleProvider";
import { commonText } from "@/i18n/messages/common";
import { trackAttrs } from "@/lib/posthog/events";

/**
 * English ⇄ हिंदी. Translates the page you are on and keeps your place:
 *  - public pages go to the same page in the other language (/x ⇄ /hi/x),
 *    as a soft navigation that does NOT scroll;
 *  - app pages (one URL) re-render in place in the other language.
 * Either way the choice is remembered for the studio and account pages.
 */
export function LanguageSwitch({ className = "", children }: { className?: string; children?: (label: ReactNode) => ReactNode }) {
  const locale = useLocale();
  const target: Locale = locale === "hi" ? "en" : "hi";
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { path } = splitLocale(pathname);
  const label = (
    // System font for "हिंदी" on English pages, so the switch alone never downloads the Hindi web font.
    <span lang={target} className={target === "hi" ? "font-[system-ui]" : undefined}>
      {LANGUAGE_NAME[target]}
    </span>
  );
  const content = (
    <>
      <Languages aria-hidden className="size-3.5" strokeWidth={1.5} />
      {children ? children(label) : label}
    </>
  );
  const common = {
    "aria-label": commonText[target].language.switchTo,
    className: `${className} ${pending ? "opacity-60" : ""}`,
    ...trackAttrs("language_switched", { to: target, from_path: path }),
  };

  if (hasLocalizedRoute(path)) {
    const href = localizedHref(path, target);
    return (
      <NextLink
        href={href}
        hrefLang={target}
        scroll={false}
        prefetch={false}
        onClick={() => rememberLocale(target)}
        {...common}
      >
        {content}
      </NextLink>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        rememberLocale(target);
        startTransition(() => router.refresh());
      }}
      {...common}
    >
      {content}
    </button>
  );
}
