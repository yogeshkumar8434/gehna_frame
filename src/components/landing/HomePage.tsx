import { HomeStructuredData } from "@/components/seo/StructuredData";
import type { Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { BeforeAfterComparison } from "./BeforeAfterComparison";
import { BenefitsSection } from "./BenefitsSection";
import { FAQSection } from "./FAQSection";
import { FinalCTA } from "./FinalCTA";
import { Footer } from "./Footer";
import { GallerySection } from "./GallerySection";
import { HeroSection } from "./HeroSection";
import { HowItWorks } from "./HowItWorks";
import { Navbar } from "./Navbar";
import { PricingSection } from "./PricingSection";
import { TestimonialsSection } from "./TestimonialsSection";
import { WhyGehnaFrame } from "./WhyGehnaFrame";
import { JewelleryRibbon } from "./motion/JewelleryRibbon";


/**
 * The marketing home page, shared by / (English) and /hi (Hindi): the same
 * sections and layout, with the text of `locale`. Client Components inside
 * read the language from the LocaleProvider (the /hi layout sets it).
 */
export function HomePage({ locale }: { locale: Locale }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 bg-obsidian px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {commonText[locale].skipToContent}
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <HeroSection locale={locale} />
        <JewelleryRibbon locale={locale} />
        <BeforeAfterComparison locale={locale} />
        <HowItWorks locale={locale} />
        <GallerySection locale={locale} />
        <BenefitsSection locale={locale} />
        <WhyGehnaFrame locale={locale} />
        <TestimonialsSection locale={locale} />
        <PricingSection locale={locale} />
        <FAQSection locale={locale} />
        <FinalCTA locale={locale} />
      </main>
      <Footer locale={locale} />
      {/* Organization, WebSite, offers (real prices) and the FAQ in this page's language. */}
      <HomeStructuredData locale={locale} />
    </>
  );
}
