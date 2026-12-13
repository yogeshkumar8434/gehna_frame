import type { JewelleryCategoryId, PhotoFormatId } from "@/lib/agent/photo-options";
import type { StyleId } from "@/lib/agent/photography-styles";
import { defineMessages } from "../define";

/**
 * Text shared across the site: navigation, footer, language switch, and the
 * display names of styles, jewellery types and photo sizes.
 *
 * Hindi glossary (keep consistent everywhere): photo फ़ोटो, jewellery ज्वेलरी,
 * credit क्रेडिट, plan प्लान, style स्टाइल, studio स्टूडियो, sign in साइन इन,
 * top-up टॉप-अप, trial pack ट्रायल पैक, download डाउनलोड. Product and style
 * names are written in Devanagari, not translated word for word.
 */

type StyleText = { name: string; tagline: string; description: string; hint: string };
type CategoryText = { label: string; sub: string };
type FormatText = { label: string; useFor: string };

export const commonText = defineMessages({
  en: {
    skipToContent: "Skip to content",
    nav: {
      main: "Main",
      homeLink: "home page",
      howItWorks: "How It Works",
      gallery: "Gallery",
      features: "Features",
      pricing: "Pricing",
      faqs: "FAQs",
      signIn: "Sign In",
      getStarted: "Get Started",
      openStudio: "Open Studio",
      yourAccount: "Your account",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      menu: "menu",
    },
    premium: {
      badge: "Premium",
      member: "Premium member",
      memberWithPlan: (plan: string) => `Premium member, ${plan} plan`,
      plan: (plan: string) => `${plan} plan`,
    },
    analytics: {
      unavailable: "Analytics are not active in this browser.",
      label: "Analytics in this browser:",
      on: "On",
      off: "Off",
      turnOff: "Turn analytics off",
      turnOn: "Turn analytics on",
    },
    language: {
      /** aria-label of the switch, in the language it switches TO. */
      switchTo: "Read this page in English",
    },
    footer: {
      tagline: "AI jewellery photography, beautifully crafted. Premium, jewellery-focused product imagery for jewellery brands and independent sellers.",
      product: "Product",
      getStartedTitle: "Get started",
      company: "Company",
      startCreating: "Start creating",
      signIn: "Sign in",
      pricing: "Pricing",
      guide: "How it works guide",
      blog: "Jewellery photography guides",
      byType: "Photoshoots by jewellery type",
      bulk: "Custom / bulk orders",
      contact: "Contact",
      privacy: "Privacy Policy",
      refund: "Refund Policy",
      terms: "Terms of Service",
      footerNav: "Footer",
      rights: (year: number) => `© ${year} GehnaFrame. All rights reserved.`,
    },
    styles: {
      modern_elegant: {
        name: "Modern Elegant",
        tagline: "Minimal · Sophisticated · Contemporary",
        description: "Clean studio light, soft neutral tones and natural skin for contemporary pieces.",
        hint: "Clean & minimal",
      },
      royal_rajasthan: {
        name: "Royal Rajasthan",
        tagline: "Traditional · Heritage · Regal",
        description: "Antique gold, deep maroon textiles and warm directional light for heritage pieces.",
        hint: "Regal heritage",
      },
      bridal_heritage: {
        name: "Bridal Heritage",
        tagline: "Wedding · Festive · Traditional",
        description: "Rich silk, deep bridal reds and graceful styling, cropped tight on the jewellery.",
        hint: "Wedding & festive",
      },
      cinematic_luxury: {
        name: "Cinematic High Jewellery",
        tagline: "Dramatic · Artistic · High luxury",
        description: "Deep jewel-toned darkness and sculpted highlights for statement pieces.",
        hint: "Dramatic & bold",
      },
      quiet_luxury: {
        name: "Quiet Luxury Lifestyle",
        tagline: "Natural · Warm · Intimate",
        description: "Natural window light and organic textures for believable, refined everyday wear.",
        hint: "Natural & warm",
      },
      signature_studio: {
        name: "Signature Product Studio",
        tagline: "Macro · Catalogue · Craftsmanship",
        description: "No model: sharp macro product photography that shows settings and craftsmanship.",
        hint: "Product only",
      },
    } satisfies Record<StyleId, StyleText>,
    categories: {
      necklace: { label: "Necklace", sub: "Haar, choker, rani haar" },
      earrings: { label: "Earrings", sub: "Jhumka, studs, chandbali" },
      ring: { label: "Ring", sub: "Finger ring" },
      bangles: { label: "Bangles", sub: "Bangles & kadas" },
      bracelet: { label: "Bracelet", sub: "Wrist jewellery" },
      pendant: { label: "Pendant", sub: "Pendant & chain" },
      set: { label: "Jewellery set", sub: "Necklace & earrings" },
      maang_tikka: { label: "Maang tikka", sub: "Forehead jewellery" },
      nose_ring: { label: "Nose ring", sub: "Nath & nose pin" },
      anklet: { label: "Payal", sub: "Anklet" },
      mangalsutra: { label: "Mangalsutra", sub: "Black-bead chain" },
      other: { label: "Something else", sub: "Let the AI decide" },
    } satisfies Record<JewelleryCategoryId, CategoryText>,
    formats: {
      catalogue: { label: "Catalogue", useFor: "Website & marketplaces" },
      square: { label: "Instagram post", useFor: "Feed posts & WhatsApp" },
      story: { label: "Story / Reel", useFor: "Instagram & WhatsApp status" },
      banner: { label: "Banner", useFor: "Website & ads" },
    } satisfies Record<PhotoFormatId, FormatText>,
  },
  hi: {
    skipToContent: "सीधे सामग्री पर जाएँ",
    nav: {
      main: "मुख्य",
      homeLink: "होम पेज",
      howItWorks: "कैसे काम करता है",
      gallery: "गैलरी",
      features: "खूबियाँ",
      pricing: "कीमत",
      faqs: "सवाल-जवाब",
      signIn: "साइन इन",
      getStarted: "शुरू करें",
      openStudio: "स्टूडियो खोलें",
      yourAccount: "आपका अकाउंट",
      openMenu: "मेन्यू खोलें",
      closeMenu: "मेन्यू बंद करें",
      menu: "मेन्यू",
    },
    premium: {
      badge: "प्रीमियम",
      member: "प्रीमियम मेंबर",
      memberWithPlan: (plan: string) => `प्रीमियम मेंबर, ${plan} प्लान`,
      plan: (plan: string) => `${plan} प्लान`,
    },
    analytics: {
      unavailable: "इस ब्राउज़र में एनालिटिक्स चालू नहीं है।",
      label: "इस ब्राउज़र में एनालिटिक्स:",
      on: "चालू",
      off: "बंद",
      turnOff: "एनालिटिक्स बंद करें",
      turnOn: "एनालिटिक्स चालू करें",
    },
    language: {
      switchTo: "हिंदी में पढ़ें (Hindi)",
    },
    footer: {
      tagline: "AI से ज्वेलरी फ़ोटोग्राफ़ी, खूबसूरती से तैयार। ज्वेलरी ब्रांड और सेलर्स के लिए प्रीमियम प्रोडक्ट फ़ोटो, जिनमें आपकी ज्वेलरी ही सबसे आगे रहती है।",
      product: "प्रोडक्ट",
      getStartedTitle: "शुरुआत करें",
      company: "कंपनी",
      startCreating: "फ़ोटो बनाना शुरू करें",
      signIn: "साइन इन",
      pricing: "कीमत",
      guide: "यह कैसे काम करता है: पूरी गाइड",
      blog: "ज्वेलरी फ़ोटोग्राफ़ी गाइड (अंग्रेज़ी)",
      byType: "ज्वेलरी के हिसाब से फ़ोटोशूट",
      bulk: "कस्टम / बल्क ऑर्डर",
      contact: "संपर्क करें",
      privacy: "प्राइवेसी पॉलिसी",
      refund: "रिफ़ंड पॉलिसी",
      terms: "सेवा की शर्तें",
      footerNav: "फ़ुटर",
      rights: (year: number) => `© ${year} GehnaFrame. सर्वाधिकार सुरक्षित।`,
    },
    styles: {
      modern_elegant: {
        name: "मॉडर्न एलिगेंट",
        tagline: "सादा · सुरुचिपूर्ण · आधुनिक",
        description: "साफ़ स्टूडियो रोशनी, हल्के न्यूट्रल रंग और नेचुरल स्किन, आज के डिज़ाइनों के लिए।",
        hint: "साफ़ और सादा",
      },
      royal_rajasthan: {
        name: "रॉयल राजस्थान",
        tagline: "पारंपरिक · विरासत · शाही",
        description: "एंटीक गोल्ड, गहरे मरून कपड़े और गर्म रोशनी, पारंपरिक ज्वेलरी के लिए।",
        hint: "शाही अंदाज़",
      },
      bridal_heritage: {
        name: "ब्राइडल हेरिटेज",
        tagline: "शादी · त्योहार · पारंपरिक",
        description: "रेशमी कपड़े, दुल्हन वाले गहरे लाल रंग और सुंदर स्टाइलिंग, ज्वेलरी पर क़रीब से फ़ोकस।",
        hint: "शादी और त्योहार",
      },
      cinematic_luxury: {
        name: "सिनेमैटिक हाई ज्वेलरी",
        tagline: "नाटकीय · कलात्मक · बेहद लग्ज़री",
        description: "गहरे रंगों का अंधेरा और उभरती चमक, बड़े स्टेटमेंट पीस के लिए।",
        hint: "बोल्ड और नाटकीय",
      },
      quiet_luxury: {
        name: "क्वाइट लग्ज़री लाइफ़स्टाइल",
        tagline: "नेचुरल · गर्मजोशी · सहज",
        description: "खिड़की से आती नेचुरल रोशनी और सादे टेक्सचर, रोज़ पहनी जाने वाली ज्वेलरी के लिए।",
        hint: "नेचुरल और सहज",
      },
      signature_studio: {
        name: "सिग्नेचर प्रोडक्ट स्टूडियो",
        tagline: "मैक्रो · कैटलॉग · कारीगरी",
        description: "बिना मॉडल: साफ़ मैक्रो प्रोडक्ट फ़ोटो, जिसमें सेटिंग और कारीगरी साफ़ दिखे।",
        hint: "सिर्फ़ प्रोडक्ट",
      },
    },
    categories: {
      necklace: { label: "हार", sub: "हार, चोकर, रानी हार" },
      earrings: { label: "ईयररिंग", sub: "झुमके, टॉप्स, चांदबाली" },
      ring: { label: "अंगूठी", sub: "उंगली की अंगूठी" },
      bangles: { label: "चूड़ियाँ", sub: "चूड़ी और कड़ा" },
      bracelet: { label: "ब्रेसलेट", sub: "कलाई की ज्वेलरी" },
      pendant: { label: "पेंडेंट", sub: "पेंडेंट और चेन" },
      set: { label: "ज्वेलरी सेट", sub: "हार और ईयररिंग" },
      maang_tikka: { label: "मांग टीका", sub: "माथे की ज्वेलरी" },
      nose_ring: { label: "नथ", sub: "नथ और नोज़ पिन" },
      anklet: { label: "पायल", sub: "पैरों की ज्वेलरी" },
      mangalsutra: { label: "मंगलसूत्र", sub: "काले मोतियों की चेन" },
      other: { label: "कुछ और", sub: "AI को तय करने दें" },
    },
    formats: {
      catalogue: { label: "कैटलॉग", useFor: "वेबसाइट और मार्केटप्लेस" },
      square: { label: "Instagram पोस्ट", useFor: "फ़ीड पोस्ट और WhatsApp" },
      story: { label: "स्टोरी / रील", useFor: "Instagram और WhatsApp स्टेटस" },
      banner: { label: "बैनर", useFor: "वेबसाइट और विज्ञापन" },
    },
  },
});
