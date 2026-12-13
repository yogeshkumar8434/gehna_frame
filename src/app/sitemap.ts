import type { MetadataRoute } from "next";
import { JEWELLERY_PAGES } from "@/content/jewellery-pages";
import { site } from "@/content/site";
import { LANGUAGE_TAG, LOCALES, localizedHref } from "@/i18n/config";

type Page = { path: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number; updated: string };

/**
 * Public, indexable pages only (sign-in, account and app pages are noindex).
 * Every page here exists in English and in Hindi (/hi/...); both are listed,
 * and each points at the other with hreflang (x-default is English).
 */
const PAGES: Page[] = [
  { path: "/", changeFrequency: "weekly", priority: 1, updated: "2026-12-13" },
  { path: "/how-it-works", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-13" },
  { path: "/ai-jewellery-photoshoot", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-13" },
  ...JEWELLERY_PAGES.map(
    (page): Page => ({ path: `/ai-jewellery-photoshoot/${page.slug}`, changeFrequency: "monthly", priority: 0.7, updated: "2026-12-13" }),
  ),
  { path: "/custom-order", changeFrequency: "yearly", priority: 0.6, updated: "2026-12-13" },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5, updated: "2026-12-13" },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-13" },
  { path: "/refund-policy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-13" },
];

/** Absolute URL; the English home page is the bare origin. */
const absolute = (href: string) => (href === "/" ? site.url : `${site.url}${href}`);

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((p) => {
    const languages: Record<string, string> = {
      [LANGUAGE_TAG.en]: absolute(localizedHref(p.path, "en")),
      [LANGUAGE_TAG.hi]: absolute(localizedHref(p.path, "hi")),
      "x-default": absolute(localizedHref(p.path, "en")),
    };
    return LOCALES.map((locale) => ({
      url: absolute(localizedHref(p.path, locale)),
      lastModified: new Date(p.updated),
      changeFrequency: p.changeFrequency,
      // The Hindi copy ranks just below its English original.
      priority: locale === "en" ? p.priority : Math.round(p.priority * 9) / 10,
      alternates: { languages },
    }));
  });
}
