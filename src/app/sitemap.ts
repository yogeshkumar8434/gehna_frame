import type { MetadataRoute } from "next";
import { JEWELLERY_PAGES } from "@/content/jewellery-pages";
import { site } from "@/content/site";

type Page = { path: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number; updated: string };

/** Public, indexable pages only (sign-in, account and app pages are noindex). */
const PAGES: Page[] = [
  { path: "", changeFrequency: "weekly", priority: 1, updated: "2026-12-11" },
  { path: "/hi", changeFrequency: "weekly", priority: 0.9, updated: "2026-12-11" },
  { path: "/how-it-works", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-11" },
  { path: "/ai-jewellery-photoshoot", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-11" },
  ...JEWELLERY_PAGES.map(
    (page): Page => ({ path: `/ai-jewellery-photoshoot/${page.slug}`, changeFrequency: "monthly", priority: 0.7, updated: "2026-12-11" }),
  ),
  { path: "/custom-order", changeFrequency: "yearly", priority: 0.6, updated: "2026-12-11" },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5, updated: "2026-12-09" },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-11" },
  { path: "/refund-policy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-10" },
];

/** The English and Hindi homepages point at each other (hreflang). */
const HOME_LANGUAGES = { "en-IN": site.url, "hi-IN": `${site.url}/hi` };

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${site.url}${p.path}`,
    lastModified: new Date(p.updated),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    ...(p.path === "" || p.path === "/hi" ? { alternates: { languages: HOME_LANGUAGES } } : {}),
  }));
}
