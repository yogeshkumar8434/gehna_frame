import { HomePage } from "@/components/landing/HomePage";
import { languageAlternates } from "@/i18n/config";
import type { Metadata } from "next";

// Title, description and Open Graph come from the root layout (English).
export const metadata: Metadata = {
  alternates: languageAlternates("/", "en"),
};

/** GehnaFrame marketing landing page (English). The Hindi version is /hi. */
export default function Home() {
  return <HomePage locale="en" />;
}
