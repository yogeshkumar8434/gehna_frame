import { BeforeAfterComparison } from "@/components/landing/BeforeAfterComparison";
import { BenefitsSection } from "@/components/landing/BenefitsSection";
import { FAQSection } from "@/components/landing/FAQSection";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { GallerySection } from "@/components/landing/GallerySection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { PricingSection } from "@/components/landing/PricingSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { WhyGehnaFrame } from "@/components/landing/WhyGehnaFrame";
import { HomeStructuredData } from "@/components/seo/StructuredData";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { "en-IN": "/", "hi-IN": "/hi", "x-default": "/" } },
};

/** GehnaFrame marketing landing page. Content lives in src/content/. */
export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 bg-obsidian px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <HeroSection />
        <BeforeAfterComparison />
        <HowItWorks />
        <GallerySection />
        <BenefitsSection />
        <WhyGehnaFrame />
        <TestimonialsSection />
        <PricingSection />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
      <HomeStructuredData />
    </>
  );
}
