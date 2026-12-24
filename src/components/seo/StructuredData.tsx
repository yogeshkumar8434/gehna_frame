import { site } from "@/content/site";
import { LANGUAGE_TAG, localizedHref, type Locale } from "@/i18n/config";
import { homeText } from "@/i18n/messages/home";
import { loadBillingConfig, TRIAL_ON_STATIC_PAGES } from "@/lib/billing/config";

/**
 * schema.org JSON-LD for the homepage: who we are (Organization), the site
 * (WebSite), what we sell (SoftwareApplication with the real one-time pack prices) and
 * the FAQ. Every value comes from the same content/config the page renders, so
 * the markup always matches what visitors see.
 */
export function HomeStructuredData({ locale = "en" }: { locale?: Locale } = {}) {
  const { plans, trial, resolution } = loadBillingConfig();
  const orgId = `${site.url}/#organization`;
  const home = locale === "en" ? site.url : `${site.url}${localizedHref("/", locale)}`;
  const pricing = `${home}#pricing`;
  const inLanguage = LANGUAGE_TAG[locale];

  const graph = [
    {
      "@type": "Organization",
      "@id": orgId,
      name: site.name,
      url: site.url,
      logo: `${site.url}/brand/gehnaframe-icon-512.png`,
      email: site.email,
      description: site.description,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: site.email,
        url: `${site.url}/contact`,
        availableLanguage: ["English", "Hindi"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      url: site.url,
      inLanguage: ["en-IN", "hi-IN"],
      publisher: { "@id": orgId },
    },
    {
      "@type": "SoftwareApplication",
      name: `${site.name}: AI jewellery photography`,
      url: home,
      inLanguage,
      applicationCategory: "DesignApplication",
      operatingSystem: "Web browser",
      description: site.description,
      publisher: { "@id": orgId },
      offers: [
        // The trial pack is hidden unless the "show-trial-pack" PostHog flag is on, so it isn't advertised to search engines.
        ...(trial.enabled && TRIAL_ON_STATIC_PAGES
          ? [
              {
                "@type": "Offer",
                name: "Trial pack",
                price: trial.priceInr,
                priceCurrency: "INR",
                url: pricing,
                description: `${trial.credits} photos in ${resolution}, one-time payment`,
              },
            ]
          : []),
        ...plans.map((plan) => ({
          "@type": "Offer",
          name: `${plan.name} pack`,
          price: plan.priceInr,
          priceCurrency: "INR",
          url: pricing,
          description: `${plan.credits} photos in ${resolution}, one-time payment, credits never expire`,
        })),
      ],
    },
    {
      "@type": "FAQPage",
      inLanguage,
      mainEntity: homeText[locale].faq.items.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ];

  // Escape "<" so the JSON can never close the script tag.
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
