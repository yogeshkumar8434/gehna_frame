import type { Metadata } from "next";
import { HomePage } from "@/components/landing/HomePage";
import { site } from "@/content/site";
import { languageAlternates, OG_LOCALE } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";

const { title, description } = homeText.hi.meta;
const fullTitle = `${title} | ${site.name}`;

export const metadata: Metadata = {
  title: { absolute: fullTitle },
  description,
  alternates: languageAlternates("/", "hi"),
  openGraph: {
    type: "website",
    siteName: site.name,
    title: fullTitle,
    description,
    url: `${site.url}/hi`,
    locale: OG_LOCALE.hi,
  },
  twitter: { card: "summary_large_image", title: fullTitle, description },
};

/** The home page in Hindi: the same page as /, with Hindi text. */
export default function HindiHome() {
  return <HomePage locale="hi" />;
}
