import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope, Noto_Sans_Devanagari } from "next/font/google";
import localFont from "next/font/local";
import { AnalyticsIdentity } from "@/components/analytics/AnalyticsIdentity";
import { SiteAnnouncement } from "@/components/analytics/SiteAnnouncement";
import { site } from "@/content/site";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

/**
 * Devanagari serif for the Hindi logo name (गहना फ्रेम), shown in the navbar on
 * first paint. Tiro Devanagari Hindi (SIL Open Font License), cut down to just
 * the logo's glyphs: 3.6 KB instead of ~83 KB. Regenerate it if the logo text
 * changes (fonttools: pyftsubset --text="गहना फ्रेम " --layout-features='*' --flavor=woff2).
 */
const tiroHindi = localFont({
  src: "./fonts/tiro-logo.woff2",
  variable: "--font-tiro-hindi",
  weight: "400",
  display: "block",
});

/**
 * Hindi text (pages under /hi and the app in Hindi). Devanagari glyphs only and
 * never preloaded: it sits in the font stacks after the Latin fonts, so the
 * browser downloads it only when a page actually shows Hindi text.
 */
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-deva",
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

/** 150–160 characters: what it is, who it's for, and why click. */
const SEO_DESCRIPTION =
  "Turn a phone photo of your jewellery into professional 2K studio, model and ecommerce photographs with AI. Six styles for jewellers, from one photo.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    // Primary search phrase first, brand last (~55 characters).
    default: `AI Jewellery Photography & Product Photoshoot | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description: SEO_DESCRIPTION,
  applicationName: site.name,
  keywords: [
    "AI jewellery photography",
    "jewellery product photography",
    "jewellery photoshoot online",
    "jewellery model photoshoot",
    "AI model for jewellery",
    "jewellery photo editing",
    "Indian jewellery ecommerce",
    "jewellery catalogue images",
    "jewelry product photos",
  ],
  category: "technology",
  // Let Google show large image previews (important for image search).
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { email: false, telephone: false, address: false },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `AI Jewellery Photography & Product Photoshoot | ${site.name}`,
    description: SEO_DESCRIPTION,
    url: site.url,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `AI Jewellery Photography & Product Photoshoot | ${site.name}`,
    description: SEO_DESCRIPTION,
  },
  // Optional HTML-tag verification for Google Search Console (DNS verification needs nothing here).
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#171613",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`light ${cormorant.variable} ${manrope.variable} ${tiroHindi.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SiteAnnouncement />
        {/* Animated text and sections start hidden until JS runs; keep them readable without JS. */}
        <noscript>
          <style>{`.split-parent,.invisible{visibility:visible!important}`}</style>
        </noscript>
        {children}
        {/* Product analytics (PostHog) start in src/instrumentation-client.ts; this links them to the signed-in user. */}
        <AnalyticsIdentity />
      </body>
    </html>
  );
}
