import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/** Public, indexable pages only (sign-in, account and app pages are noindex). */
const PAGES: { path: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number; updated: string }[] = [
  { path: "", changeFrequency: "weekly", priority: 1, updated: "2026-12-11" },
  { path: "/how-it-works", changeFrequency: "monthly", priority: 0.8, updated: "2026-12-11" },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5, updated: "2026-12-09" },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-11" },
  { path: "/refund-policy", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-10" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${site.url}${p.path}`,
    lastModified: new Date(p.updated),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
