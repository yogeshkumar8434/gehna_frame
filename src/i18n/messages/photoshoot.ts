import { defineMessages } from "../define";

/**
 * /ai-jewellery-photoshoot and its per-type pages (the per-type text itself is
 * in src/content/jewellery-pages.ts).
 */
export const photoshootText = defineMessages({
  en: {
    index: {
      title: "AI Jewellery Photoshoot for Every Type of Jewellery",
      description:
        "AI jewellery photoshoots for necklaces, earrings, rings, bangles, pendants and bridal jewellery. Upload one phone photo and get a studio-quality model or product photo.",
      eyebrow: "AI jewellery photoshoot",
      h1: "A photoshoot for every piece in your collection",
      intro:
        "Choose your jewellery type to see real before-and-after examples, the styles that suit it best, and tips for taking the phone photo.",
      start: "Start your photoshoot",
    },
    type: {
      home: "Home",
      section: "AI jewellery photoshoot",
      fromPerPhoto: (price: string) => `From ${price} per photo`,
      trial: (credits: number, price: string) => `New here? Try ${credits} photos for ${price} with the trial pack. One-time payment, no autopay.`,
      free: (photos: number) => `New here? Your first ${photos} photos are free (with a small GehnaFrame watermark).`,
      before: "Before · phone photo",
      after: (style: string) => `After · ${style}`,
      bestStyles: (name: string) => `Best styles for ${name.toLowerCase()}`,
      howTo: (name: string) => `How to photograph ${name.toLowerCase()} for the best result`,
      guide: "Read the full step-by-step guide",
      questions: "Questions",
      more: "More jewellery types",
    },
  },
  hi: {
    index: {
      title: "हर तरह की ज्वेलरी के लिए AI ज्वेलरी फ़ोटोशूट",
      description:
        "हार, ईयररिंग, अंगूठी, चूड़ियाँ, पेंडेंट और ब्राइडल ज्वेलरी के लिए AI फ़ोटोशूट। एक मोबाइल फ़ोटो अपलोड करें और स्टूडियो जैसी मॉडल या प्रोडक्ट फ़ोटो पाएँ।",
      eyebrow: "AI ज्वेलरी फ़ोटोशूट",
      h1: "आपके कलेक्शन के हर पीस के लिए फ़ोटोशूट",
      intro:
        "अपनी ज्वेलरी का टाइप चुनिए और देखिए असली पहले-और-बाद वाले उदाहरण, उसके लिए सबसे अच्छे स्टाइल, और मोबाइल से फ़ोटो खींचने के टिप्स।",
      start: "अपना फ़ोटोशूट शुरू करें",
    },
    type: {
      home: "होम",
      section: "AI ज्वेलरी फ़ोटोशूट",
      fromPerPhoto: (price: string) => `सिर्फ़ ${price} प्रति फ़ोटो से शुरू`,
      trial: (credits: number, price: string) => `पहली बार आए हैं? एक बार मिलने वाले ट्रायल पैक में ${price} में ${credits} फ़ोटो बनाकर देखिए। कोई ऑटोपे नहीं।`,
      free: (photos: number) => `पहली बार आए हैं? आपकी पहली ${photos} फ़ोटो मुफ़्त हैं (GehnaFrame के छोटे वॉटरमार्क के साथ)।`,
      before: "पहले · मोबाइल फ़ोटो",
      after: (style: string) => `बाद में · ${style}`,
      bestStyles: (name: string) => `${name} के लिए सबसे अच्छे स्टाइल`,
      howTo: (name: string) => `${name} की अच्छी फ़ोटो कैसे खींचें`,
      guide: "पूरी स्टेप-बाय-स्टेप गाइड पढ़ें",
      questions: "सवाल-जवाब",
      more: "ज्वेलरी के और टाइप",
    },
  },
});
