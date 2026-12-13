import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/content/blog";
import { JEWELLERY_PAGES } from "@/content/jewellery-pages";
import { showcasePairs } from "@/content/media";
import { site } from "@/content/site";
import { LANGUAGE_TAG, LOCALES, localizedHref, type Locale } from "@/i18n/config";

type Page = {
  path: string;
  changeFrequency: "weekly" | "monthly" | "yearly";
  priority: number;
  /** Date of the last meaningful content change (YYYY-MM-DD). */
  updated: string;
  /** Languages the page exists in. Default: English and Hindi. */
  locales?: readonly Locale[];
  /** Public marketing images on the page (relative /_next/static URLs). */
  images?: string[];
};

const pairImages = (...pairs: (keyof typeof showcasePairs)[]) => pairs.flatMap((id) => [showcasePairs[id].after.src.src, showcasePairs[id].before.src.src]);

/**
 * Public, indexable pages only (sign-in, account and app pages are noindex).
 * Bilingual pages list both URLs, each pointing at the other with hreflang
 * (x-default is English). English-only pages (the blog) list only English.
 * Only public marketing images appear here, never customer photos.
 */
const SITEMAP_PAGES: Page[] = [
  { path: "/", changeFrequency: "weekly", priority: 1, updated: "2026-12-13", images: pairImages("jhumkaRoyal", "choker", "ring", "kada") },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.9, updated: "2026-12-13" },
  { path: "/how-it-works", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-13" },
  { path: "/ai-jewellery-photoshoot", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-13" },
  ...JEWELLERY_PAGES.map(
    (page): Page => ({
      path: `/ai-jewellery-photoshoot/${page.slug}`,
      changeFrequency: "monthly",
      priority: 0.7,
      updated: "2026-12-13",
      images: [page.example.after.src.src, page.example.before.src.src],
    }),
  ),
  { path: "/blog", changeFrequency: "weekly", priority: 0.7, updated: BLOG_POSTS[0]?.updated ?? "2026-12-13", locales: ["en"] },
  ...BLOG_POSTS.map(
    (post): Page => ({
      path: `/blog/${post.slug}`,
      changeFrequency: "monthly",
      priority: 0.6,
      updated: post.updated,
      locales: ["en"],
      images: pairImages(post.heroPair),
    }),
  ),
  { path: "/custom-order", changeFrequency: "yearly", priority: 0.6, updated: "2026-12-13" },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5, updated: "2026-12-13" },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-13" },
  { path: "/refund-policy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-13" },
];

/** Absolute URL; the English home page is the bare origin. */
const absolute = (href: string) => (href === "/" ? site.url : `${site.url}${href}`);

export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_PAGES.flatMap((p) => {
    const locales = p.locales ?? LOCALES;
    const languages: Record<string, string> = Object.fromEntries(locales.map((l) => [LANGUAGE_TAG[l], absolute(localizedHref(p.path, l))]));
    languages["x-default"] = absolute(localizedHref(p.path, "en"));
    return locales.map((locale) => ({
      url: absolute(localizedHref(p.path, locale)),
      lastModified: new Date(p.updated),
      changeFrequency: p.changeFrequency,
      // The Hindi copy ranks just below its English original.
      priority: locale === "en" ? p.priority : Math.round(p.priority * 9) / 10,
      alternates: { languages },
      images: p.images?.map((src) => `${site.url}${src}`),
    }));
  });
}
