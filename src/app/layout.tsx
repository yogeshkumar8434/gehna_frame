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

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "AI jewellery photography",
    "jewellery product photos",
    "jewellery model photoshoot",
    "Indian jewellery ecommerce",
    "jewellery catalogue images",
  ],
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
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
