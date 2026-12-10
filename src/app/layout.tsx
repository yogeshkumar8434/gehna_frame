import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope, Tiro_Devanagari_Hindi } from "next/font/google";
import Script from "next/script";
import { site } from "@/content/site";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

/** Devanagari serif for the Hindi logo name (गहना फ्रेम), shown in the navbar on first paint. */
const tiroHindi = Tiro_Devanagari_Hindi({
  variable: "--font-tiro-hindi",
  subsets: ["devanagari"],
  weight: "400",
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

/** 150–160 characters: what it is, who it's for, and why click. */
const SEO_DESCRIPTION =
  "Turn a phone photo of your jewellery into studio-quality model and product photographs in minutes. Six luxury styles for Indian jewellery brands and sellers.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    // Primary search phrase first, brand last (~55 characters).
    default: `AI Jewellery Photography for Online Stores | ${site.name}`,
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
    title: `AI Jewellery Photography for Online Stores | ${site.name}`,
    description: SEO_DESCRIPTION,
    url: site.url,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `AI Jewellery Photography for Online Stores | ${site.name}`,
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
      className={`light ${cormorant.variable} ${manrope.variable} ${tiroHindi.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Animated text and sections start hidden until JS runs; keep them readable without JS. */}
        <noscript>
          <style>{`.split-parent,.invisible{visibility:visible!important}`}</style>
        </noscript>
        {children}
        {/* Visitor analytics (Umami Cloud): production builds only, and only on the live domains. */}
        {process.env.NODE_ENV === "production" && site.analytics.umamiWebsiteId ? (
          <Script
            src={site.analytics.umamiScriptUrl}
            data-website-id={site.analytics.umamiWebsiteId}
            data-domains={site.analytics.domains.join(",")}
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
