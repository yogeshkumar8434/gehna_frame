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
  /** Contact page — hidden while null. */
  contact: string | null;
  /** e.g. "/privacy" — hidden while null. */
  privacy: string | null;
  /** e.g. "/terms" — hidden while null. */
  terms: string | null;
  /** Cancellation & refund policy — hidden while null. */
  refund: string | null;
};

const links: SiteLinks = {
  create: "/create",
  signIn: "/sign-in",
  contact: "/contact",
  privacy: "/privacy",
  terms: null,
  refund: "/refund-policy",
};

export const site = {
  name: "GehnaFrame",
  tagline: "AI jewellery photography, beautifully crafted.",
  description:
    "Upload a photo of your jewellery and create premium, jewellery-focused product images for your online store, catalogue and campaigns — without organising a traditional studio photoshoot.",
  /** Canonical public address (used for SEO, sitemaps and links). Override with NEXT_PUBLIC_SITE_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://gehnaframe.in").replace(/\/+$/, ""),
  /** Static so pages can be fully prerendered (Cache Components). Update yearly. */
  copyrightYear: 2026,
  /** Public contact address (shown on the site; contact-form messages go here). */
  email: "hello@gehnaframe.in",
  links,
  analytics: {
    /**
     * Umami Cloud (cookieless, no personal data). The website ID is public — it
     * is visible in the page source anyway. Override with
     * NEXT_PUBLIC_UMAMI_WEBSITE_ID; set it to an empty value to turn tracking off.
     */
    umamiWebsiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "83d9beeb-30bb-481c-bbf3-fbb8611ebe01",
    umamiScriptUrl: "https://cloud.umami.is/script.js",
    /** Only these hostnames are counted, so local and CI runs never pollute the stats. */
    domains: ["gehnaframe.in", "www.gehnaframe.in"],
  },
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
