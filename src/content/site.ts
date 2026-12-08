/**
 * Site-wide configuration for the GehnaFrame marketing site.
 *
 * Links set to `null` are hidden until they exist — never point a visitor at a
 * page or address that has not been published.
 */
export type SiteLinks = {
  /** Where every primary CTA goes. The existing generation studio. */
  create: string;
  /** Better Auth sign-in page. */
  signIn: string;
  /** e.g. "mailto:hello@your-domain" — hidden while null. */
  contact: string | null;
  /** e.g. "/privacy" — hidden while null. */
  privacy: string | null;
  /** e.g. "/terms" — hidden while null. */
  terms: string | null;
};

const links: SiteLinks = {
  create: "/create",
  signIn: "/sign-in",
  contact: null,
  privacy: null,
  terms: null,
};

export const site = {
  name: "GehnaFrame",
  tagline: "AI jewellery photography, beautifully crafted.",
  description:
    "Upload a photo of your jewellery and create premium, jewellery-focused product images for your online store, catalogue and campaigns — without organising a traditional studio photoshoot.",
  /** Set NEXT_PUBLIC_SITE_URL in production so Open Graph URLs are absolute. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Static so pages can be fully prerendered (Cache Components). Update yearly. */
  copyrightYear: 2026,
  links,
};

export type NavItem = { label: string; href: `#${string}` };

/** In-page anchors. Keep `href` in sync with each section's `id`. */
export const navItems: NavItem[] = [
  { label: "How It Works", href: "#how-it-works" },
  { label: "Gallery", href: "#gallery" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQs", href: "#faq" },
];
