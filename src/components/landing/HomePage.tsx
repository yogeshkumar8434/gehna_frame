import { HomeStructuredData } from "@/components/seo/StructuredData";
import { LANGUAGE_TAG, type Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { homeText } from "@/i18n/messages/home";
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

/** FAQPage JSON-LD in the page's language (the Hindi page's FAQ). */
function FaqStructuredData({ locale }: { locale: Locale }) {
  const json = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: LANGUAGE_TAG[locale],
    mainEntity: homeText[locale].faq.items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
  // Escape "<" so the JSON can never close the script tag.
  const html = JSON.stringify(json).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: html }} />;
}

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
      {/*
        HomeStructuredData (Organization, WebSite, offers and the English FAQ)
        belongs to the English page. The Hindi page gets its FAQ in Hindi only,
        so search engines never see two FAQPage blocks on one URL.
      */}
      {locale === "en" ? <HomeStructuredData /> : <FaqStructuredData locale={locale} />}
    </>
  );
}
