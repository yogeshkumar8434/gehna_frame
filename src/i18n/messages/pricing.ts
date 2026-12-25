import type { PlanId } from "@/content/plans";
import { defineMessages } from "../define";

/**
 * Pricing text: credit pack names and copy, the trial pack, and the pricing
 * section on the home page. Prices and credit counts are NOT here; they come
 * from src/lib/billing/config.ts and are passed in already formatted.
 *
 * "{resolution}" in a feature line is replaced with the configured output
 * size (e.g. 2K). Only list things the product actually does today. No em
 * dashes in user-facing text.
 */

type PackText = {
  name: string;
  audience: string;
  idealFor: string;
  features: string[];
  /** Small label on the card, or null. */
  badge: string | null;
};

export const pricingText = defineMessages({
  en: {
    eyebrow: "Pricing",
    titleLead: "Luxury jewellery photography.",
    titleEmphasis: "Without the luxury price.",
    description: (resolution: string, lowest: string) =>
      `Turn your jewellery photos into professional ${resolution} images with AI. Premium jewellery photography from ${lowest} per photo. One credit is one finished photo.`,
    lowestNote: (lowest: string, packName: string, packPrice: string, credits: number, entryPrice: string) =>
      `${lowest} per photo is the ${packName} pack (${packPrice} for ${credits} photos). Packs start at ${entryPrice}.`,
    oneTime: "One-time payment. Credits never expire.",
    noSubscription: "No subscription and nothing renews. Buy again only when you need more photos.",
    trial: {
      lead: (credits: number, price: string) => `New here? Try ${credits} photos for ${price}.`,
      sub: "One-time payment with no autopay. When your trial photos are used up, no money is deducted automatically. No watermark. Available once, as your first purchase.",
      cta: "Get the trial pack",
    },
    free: {
      lead: (photos: number) => `New here? Your first ${photos} photos are free.`,
      sub: "Just verify your email. Free photos carry a small GehnaFrame watermark; photos from a credit pack are clean.",
      cta: "Start free",
    },
    pack: {
      oneTimeLabel: "One-time payment",
      photos: (credits: string) => `${credits} photo credits`,
      perPhoto: (price: string) => `≈ ${price} per photo`,
      save: (percent: number) => `Save ${percent}% per photo`,
      neverExpire: "Credits never expire",
      cta: (name: string) => `Buy ${name} pack`,
    },
    packs: {
      starter: {
        name: "Starter",
        audience: "For independent sellers and Instagram shops upgrading their first photos.",
        idealFor: "Refresh your best sellers.",
        features: ["Native {resolution} jewellery photographs", "All six photography styles", "Full-resolution downloads, no watermark", "Credits never expire"],
        badge: null,
      },
      growth: {
        name: "Growth",
        audience: "For growing jewellery businesses adding new designs every week.",
        idealFor: "Shoot every new arrival, in more than one style.",
        features: ["Everything in Starter", "Lower price per photo", "Room for regular catalogue updates", "Credits never expire"],
        badge: "Most Popular",
      },
      studio: {
        name: "Brand / Studio",
        audience: "For jewellery brands, manufacturers and studios with large catalogues.",
        idealFor: "Collection launches and festive campaigns.",
        features: ["Everything in Growth", "Best price per photo of any pack", "Credits never expire"],
        badge: "Best Value",
      },
    } satisfies Record<PlanId, PackText> as Record<PlanId, PackText>,
    trialPack: {
      name: "Trial pack",
      features: [
        "Professional jewellery photographs",
        "Native {resolution} image generation",
        "All six photography styles",
        "Full-resolution downloads, no watermark",
        "One-time payment, no autopay, no subscription",
      ],
    },
    enterprise: {
      name: "Enterprise",
      audience: "For wholesalers, manufacturers and brands with hundreds of designs.",
      price: "Custom",
      headline: "Pricing and credits made for your volume",
      sub: "We call you back to understand your catalogue.",
      features: ["Custom pricing and credit allocation", "Everything in Brand / Studio", "Talk to our team about a tailored order"],
      cta: "Request a call",
    },
    inclusionsTitle: "Every pack includes",
    inclusions: [
      "Native {resolution} jewellery photographs",
      "All six photography styles",
      "Full-resolution downloads, no watermark",
      "Jewellery-aware AI that plans every shot",
      "Credit returned automatically if a photo fails",
      "Credits never expire",
      "Secure checkout with Razorpay",
    ],
    finePrint:
      "Prices are in Indian rupees and are the full amount you pay, with no extra fees at checkout. Every pack is a one-time payment: there is no subscription and nothing renews. All payments are final.",
    refundLink: "Cancellation & Refund Policy",
    howCredits: {
      title: "How credits work",
      lines: [
        "1 credit = 1 finished photo.",
        "Credits never expire, so use them at your own pace.",
        "If a photo fails, its credit comes back automatically.",
        "Need more? Buy any pack again whenever you like.",
      ],
      cta: "See your credits",
    },
  },
  hi: {
    eyebrow: "कीमत",
    titleLead: "लग्ज़री ज्वेलरी फ़ोटोग्राफ़ी।",
    titleEmphasis: "बिना लग्ज़री कीमत के।",
    description: (resolution: string, lowest: string) =>
      `AI से अपनी ज्वेलरी की फ़ोटो को प्रोफ़ेशनल ${resolution} फ़ोटो में बदलें। प्रीमियम ज्वेलरी फ़ोटोग्राफ़ी, सिर्फ़ ${lowest} प्रति फ़ोटो से। एक क्रेडिट यानी एक तैयार फ़ोटो।`,
    lowestNote: (lowest: string, packName: string, packPrice: string, credits: number, entryPrice: string) =>
      `${lowest} प्रति फ़ोटो ${packName} पैक की कीमत है (${credits} फ़ोटो के लिए ${packPrice})। पैक ${entryPrice} से शुरू होते हैं।`,
    oneTime: "एक बार का भुगतान। क्रेडिट कभी एक्सपायर नहीं होते।",
    noSubscription: "कोई सब्सक्रिप्शन नहीं, कुछ भी अपने-आप रिन्यू नहीं होता। जब और फ़ोटो चाहिए, तभी दोबारा खरीदें।",
    trial: {
      lead: (credits: number, price: string) => `पहली बार आए हैं? ${price} में ${credits} फ़ोटो बनाकर देखें।`,
      sub: "एक बार का भुगतान, कोई ऑटोपे नहीं। ट्रायल की फ़ोटो खत्म होने पर अपने-आप कोई पैसा नहीं कटेगा। कोई वॉटरमार्क नहीं। सिर्फ़ एक बार, आपकी पहली खरीद के रूप में।",
      cta: "ट्रायल पैक लें",
    },
    free: {
      lead: (photos: number) => `पहली बार आए हैं? आपकी पहली ${photos} फ़ोटो मुफ़्त हैं।`,
      sub: "बस अपना ईमेल वेरिफ़ाई करें। मुफ़्त फ़ोटो पर GehnaFrame का छोटा वॉटरमार्क होता है; क्रेडिट पैक से बनी फ़ोटो बिना वॉटरमार्क की होती हैं।",
      cta: "मुफ़्त शुरू करें",
    },
    pack: {
      oneTimeLabel: "एक बार का भुगतान",
      photos: (credits: string) => `${credits} फ़ोटो क्रेडिट`,
      perPhoto: (price: string) => `≈ ${price} प्रति फ़ोटो`,
      save: (percent: number) => `हर फ़ोटो पर ${percent}% बचत`,
      neverExpire: "क्रेडिट कभी एक्सपायर नहीं होते",
      cta: (name: string) => `${name} पैक खरीदें`,
    },
    packs: {
      starter: {
        name: "स्टार्टर",
        audience: "इंडिपेंडेंट सेलर्स और Instagram शॉप्स के लिए, जो अपनी पहली फ़ोटो बेहतर बनाना चाहते हैं।",
        idealFor: "अपने सबसे ज़्यादा बिकने वाले डिज़ाइनों की फ़ोटो नई करें।",
        features: ["नेटिव {resolution} ज्वेलरी फ़ोटो", "सभी छह फ़ोटोग्राफ़ी स्टाइल", "फ़ुल-रिज़ॉल्यूशन डाउनलोड, कोई वॉटरमार्क नहीं", "क्रेडिट कभी एक्सपायर नहीं होते"],
        badge: null,
      },
      growth: {
        name: "ग्रोथ",
        audience: "बढ़ते ज्वेलरी बिज़नेस के लिए, जो हर हफ़्ते नए डिज़ाइन जोड़ते हैं।",
        idealFor: "हर नए डिज़ाइन की फ़ोटो, एक से ज़्यादा स्टाइल में।",
        features: ["स्टार्टर की हर सुविधा", "हर फ़ोटो की कम कीमत", "कैटलॉग को बार-बार अपडेट करने लायक क्रेडिट", "क्रेडिट कभी एक्सपायर नहीं होते"],
        badge: "सबसे लोकप्रिय",
      },
      studio: {
        name: "ब्रांड / स्टूडियो",
        audience: "बड़े कैटलॉग वाले ज्वेलरी ब्रांड, मैन्युफ़ैक्चरर और स्टूडियो के लिए।",
        idealFor: "नए कलेक्शन के लॉन्च और त्योहारों के कैंपेन के लिए।",
        features: ["ग्रोथ की हर सुविधा", "सभी पैक में हर फ़ोटो की सबसे कम कीमत", "क्रेडिट कभी एक्सपायर नहीं होते"],
        badge: "सबसे किफ़ायती",
      },
    },
    trialPack: {
      name: "ट्रायल पैक",
      features: [
        "प्रोफ़ेशनल ज्वेलरी फ़ोटो",
        "नेटिव {resolution} फ़ोटो",
        "सभी छह फ़ोटोग्राफ़ी स्टाइल",
        "फ़ुल-रिज़ॉल्यूशन डाउनलोड, कोई वॉटरमार्क नहीं",
        "एक बार का भुगतान, कोई ऑटोपे या सब्सक्रिप्शन नहीं",
      ],
    },
    enterprise: {
      name: "एंटरप्राइज़",
      audience: "होलसेलर, मैन्युफ़ैक्चरर और सैकड़ों डिज़ाइन वाले ब्रांड के लिए।",
      price: "कस्टम",
      headline: "आपकी ज़रूरत के हिसाब से कीमत और क्रेडिट",
      sub: "आपका कैटलॉग समझने के लिए हम आपको कॉल करेंगे।",
      features: ["कस्टम कीमत और क्रेडिट", "ब्रांड / स्टूडियो की हर सुविधा", "अपने ऑर्डर के बारे में हमारी टीम से बात करें"],
      cta: "कॉल के लिए अनुरोध करें",
    },
    inclusionsTitle: "हर पैक में शामिल",
    inclusions: [
      "नेटिव {resolution} ज्वेलरी फ़ोटो",
      "सभी छह फ़ोटोग्राफ़ी स्टाइल",
      "फ़ुल-रिज़ॉल्यूशन डाउनलोड, कोई वॉटरमार्क नहीं",
      "ज्वेलरी समझने वाला AI, जो हर शॉट की प्लानिंग करता है",
      "फ़ोटो न बने तो क्रेडिट अपने-आप वापस",
      "क्रेडिट कभी एक्सपायर नहीं होते",
      "Razorpay से सुरक्षित भुगतान",
    ],
    finePrint:
      "कीमतें भारतीय रुपये में हैं और यही पूरी रक़म है जो आप चुकाते हैं, चेकआउट पर कोई अतिरिक्त फ़ीस नहीं। हर पैक एक बार का भुगतान है: कोई सब्सक्रिप्शन नहीं, कुछ भी रिन्यू नहीं होता। सभी भुगतान अंतिम हैं।",
    refundLink: "कैंसलेशन और रिफ़ंड पॉलिसी",
    howCredits: {
      title: "क्रेडिट कैसे काम करते हैं",
      lines: [
        "1 क्रेडिट = 1 तैयार फ़ोटो।",
        "क्रेडिट कभी एक्सपायर नहीं होते, अपनी सुविधा से इस्तेमाल करें।",
        "अगर कोई फ़ोटो नहीं बनती, तो उसका क्रेडिट अपने-आप वापस आ जाता है।",
        "और चाहिए? कोई भी पैक जब चाहें दोबारा खरीदें।",
      ],
      cta: "अपने क्रेडिट देखें",
    },
  },
});

/** Replace "{resolution}" in feature lines with the configured output size. */
export function withResolution(lines: readonly string[], resolution: string): string[] {
  return lines.map((line) => line.replaceAll("{resolution}", resolution));
}
