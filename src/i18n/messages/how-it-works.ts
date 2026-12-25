import type { StyleId } from "@/lib/agent/photography-styles";
import { defineMessages } from "../define";

type Step = { title: string; body: string };
type Pricing = { trial: { credits: number; price: string } | null; fromPack: string; freePhotos: number };

/** /how-it-works and /hi/how-it-works. */
export const howItWorksText = defineMessages({
  en: {
    title: "How to Create AI Jewellery Photos: Step-by-Step Guide",
    description:
      "Learn how to turn a phone photo of your jewellery into a studio-quality model or product photograph with GehnaFrame: upload, choose a style, let the AI create it, download.",
    eyebrow: "Guide",
    h1Lead: "How to create ",
    h1Em: "AI jewellery photos",
    h1Tail: " with GehnaFrame",
    intro:
      "GehnaFrame turns an ordinary phone photo of your jewellery into a studio-quality photograph, on a model or as a product shot, in about a minute. No photographer, studio or model booking needed. Here is exactly how it works.",
    createFirst: "Create your first photo",
    seePricing: "See pricing",
    stepsHeading: "Four steps, about two minutes",
    steps: [
      {
        title: "Upload a photo of your jewellery",
        body: "Take a clear photo with your phone. A counter, your hand or a tray all work. One piece (or one matching set) per photo works best. JPG, PNG and WebP are supported.",
      },
      {
        title: "Choose a photography style",
        body: "Pick one of six art-directed looks, from clean studio product shots to royal Rajasthani palaces and bridal portraits. Each style sets the model, wardrobe, light and background.",
      },
      {
        title: "Let GehnaFrame create the shot",
        body: "The AI studies your piece (its type, metal, stones and size), then plans the pose, framing and lighting around it. It takes about a minute. If a photo can't be created, its credit is returned automatically.",
      },
      {
        title: "Compare and download",
        body: "Your new photograph appears next to your original, so you can check every detail before you download it for your website, marketplace listing, catalogue or social media.",
      },
    ] as Step[],
    stepUploadAlt: "A phone photo of temple jhumka earrings held in a hand",
    working: ["Reading the jewellery", "Planning the shot", "Lighting the scene"],
    tipsHeading: "Tips for the best results",
    tipsIntro:
      "The better GehnaFrame can see your piece, the more faithfully it can photograph it. You don't need a professional camera, just a clear, honest photo.",
    doTitle: "Do",
    dontTitle: "Avoid",
    do: [
      "Shoot in daylight or bright, even light",
      "Keep the whole piece in frame and in focus",
      "Photograph one piece or one matching set at a time",
      "Show the front of the piece, as a customer would see it",
    ],
    dont: [
      "Heavy filters, beauty effects or strong colour edits",
      "Blurry, very dark or heavily cropped photos",
      "Several different pieces mixed in one photo",
      "Screenshots of other people's product photos",
    ],
    stylesHeading: "The six photography styles",
    stylesIntro:
      "Every style is art-directed for jewellery: the model, wardrobe, setting and light are chosen to flatter the piece, never to compete with it.",
    bestFor: "Best for: ",
    bestForByStyle: {
      modern_elegant: "Delicate diamond pendants, minimalist rings, everyday gold and contemporary designs.",
      royal_rajasthan: "Kundan, polki, meenakari, temple and heritage-inspired gold jewellery.",
      bridal_heritage: "Bridal sets, chokers, rani haar, maang tikka, nath, kadas and festive gold.",
      cinematic_luxury: "Statement diamonds, coloured gemstones, cocktail rings and high-jewellery necklaces.",
      quiet_luxury: "Everyday gold, fine chains, studs, stackable rings and lightweight bangles.",
      signature_studio: "Any piece. Especially good for showing stone settings, chain structure and fine craftsmanship.",
    } satisfies Record<StyleId, string>,
    examplesHeading: "Before and after",
    examplesIntro: "Real GehnaFrame results. Each one started as a single, ordinary phone photo.",
    before: "Before",
    after: "After",
    ctaHeading: "Ready to photograph your collection?",
    ctaBody: ({ trial, fromPack, freePhotos }: Pricing) =>
      trial
        ? `Try ${trial.credits} photos for ${trial.price} (one-time payment, no autopay), then buy credit packs from ${fromPack}. One credit = one finished photograph, and credits never expire.`
        : `${freePhotos > 0 ? `Your first ${freePhotos} photos are free (with a GehnaFrame watermark). ` : ""}Credit packs start at ${fromPack}. One credit = one finished photograph, and credits never expire.`,
    startCreating: "Start creating",
    viewPacks: "See credit packs",
    toolName: "A smartphone camera",
  },
  hi: {
    title: "AI ज्वेलरी फ़ोटो कैसे बनाएँ: स्टेप-बाय-स्टेप गाइड",
    description:
      "जानिए GehnaFrame से अपनी ज्वेलरी की मोबाइल फ़ोटो को मॉडल या प्रोडक्ट वाली स्टूडियो जैसी फ़ोटो में कैसे बदलें: फ़ोटो अपलोड करें, स्टाइल चुनें, AI से फ़ोटो बनवाएँ और डाउनलोड करें।",
    eyebrow: "गाइड",
    h1Lead: "GehnaFrame से ",
    h1Em: "AI ज्वेलरी फ़ोटो",
    h1Tail: " कैसे बनाएँ",
    intro:
      "GehnaFrame आपकी ज्वेलरी की साधारण मोबाइल फ़ोटो को लगभग एक मिनट में स्टूडियो जैसी फ़ोटो में बदल देता है, मॉडल पर पहनी हुई या सिर्फ़ प्रोडक्ट की। फ़ोटोग्राफ़र, स्टूडियो या मॉडल बुक करने की ज़रूरत नहीं। यह ऐसे काम करता है।",
    createFirst: "अपनी पहली फ़ोटो बनाएँ",
    seePricing: "कीमत देखें",
    stepsHeading: "चार स्टेप, लगभग दो मिनट",
    steps: [
      {
        title: "अपनी ज्वेलरी की फ़ोटो अपलोड करें",
        body: "मोबाइल से एक साफ़ फ़ोटो खींचिए। काउंटर, हथेली या ट्रे, कहीं भी रखकर खींच सकते हैं। एक फ़ोटो में एक पीस (या एक मैचिंग सेट) सबसे अच्छा रहता है। JPG, PNG और WebP फ़ोटो चलती हैं।",
      },
      {
        title: "फ़ोटोग्राफ़ी स्टाइल चुनें",
        body: "छह खास स्टाइल में से एक चुनिए, साफ़ स्टूडियो प्रोडक्ट फ़ोटो से लेकर राजस्थानी महल और दुल्हन वाली फ़ोटो तक। हर स्टाइल मॉडल, कपड़े, रोशनी और बैकग्राउंड तय करता है।",
      },
      {
        title: "GehnaFrame को फ़ोटो बनाने दें",
        body: "AI आपके पीस को समझता है (उसका टाइप, धातु, पत्थर और साइज़), फिर उसी हिसाब से पोज़, फ़्रेम और रोशनी तय करता है। इसमें लगभग एक मिनट लगता है। अगर फ़ोटो नहीं बन पाती, तो उसका क्रेडिट अपने आप वापस आ जाता है।",
      },
      {
        title: "मिलाकर देखें और डाउनलोड करें",
        body: "नई फ़ोटो आपकी असली फ़ोटो के बगल में दिखती है, ताकि आप हर बारीकी जाँच सकें। फिर उसे अपनी वेबसाइट, मार्केटप्लेस, कैटलॉग या सोशल मीडिया के लिए डाउनलोड कीजिए।",
      },
    ],
    stepUploadAlt: "हाथ में पकड़े टेंपल झुमकों की मोबाइल फ़ोटो",
    working: ["ज्वेलरी को समझ रहे हैं", "फ़ोटो की प्लानिंग", "रोशनी सेट कर रहे हैं"],
    tipsHeading: "अच्छे नतीजों के लिए टिप्स",
    tipsIntro:
      "GehnaFrame आपके पीस को जितना साफ़ देख पाएगा, फ़ोटो उतनी ही सही बनेगी। प्रोफ़ेशनल कैमरे की ज़रूरत नहीं, बस एक साफ़ और असली फ़ोटो चाहिए।",
    doTitle: "यह करें",
    dontTitle: "इनसे बचें",
    do: [
      "दिन की रोशनी या तेज़, एक जैसी रोशनी में फ़ोटो खींचें",
      "पूरा पीस फ़्रेम में और फ़ोकस में रखें",
      "एक बार में एक पीस या एक मैचिंग सेट की फ़ोटो लें",
      "पीस का आगे वाला हिस्सा दिखाएँ, जैसा ग्राहक देखेगा",
    ],
    dont: [
      "भारी फ़िल्टर, ब्यूटी इफ़ेक्ट या रंगों में ज़्यादा बदलाव",
      "धुंधली, बहुत अंधेरी या बहुत ज़्यादा कटी हुई फ़ोटो",
      "एक फ़ोटो में कई अलग-अलग पीस",
      "दूसरों की प्रोडक्ट फ़ोटो के स्क्रीनशॉट",
    ],
    stylesHeading: "छह फ़ोटोग्राफ़ी स्टाइल",
    stylesIntro:
      "हर स्टाइल ज्वेलरी के लिए बनाया गया है: मॉडल, कपड़े, जगह और रोशनी ऐसे चुने जाते हैं कि ज्वेलरी और खूबसूरत लगे, उससे ध्यान न हटे।",
    bestFor: "किसके लिए सबसे अच्छा: ",
    bestForByStyle: {
      modern_elegant: "नाज़ुक डायमंड पेंडेंट, सादी अंगूठियाँ, रोज़ पहनने वाला गोल्ड और मॉडर्न डिज़ाइन।",
      royal_rajasthan: "कुंदन, पोल्की, मीनाकारी, टेंपल और पारंपरिक गोल्ड ज्वेलरी।",
      bridal_heritage: "ब्राइडल सेट, चोकर, रानी हार, मांग टीका, नथ, कड़े और त्योहार वाला गोल्ड।",
      cinematic_luxury: "बड़े डायमंड, रंगीन कीमती पत्थर, कॉकटेल अंगूठियाँ और हाई ज्वेलरी हार।",
      quiet_luxury: "रोज़ पहनने वाला गोल्ड, पतली चेन, टॉप्स, स्टैक करने वाली अंगूठियाँ और हल्की चूड़ियाँ।",
      signature_studio: "कोई भी पीस। पत्थरों की सेटिंग, चेन की बनावट और बारीक कारीगरी दिखाने के लिए सबसे अच्छा।",
    },
    examplesHeading: "पहले और बाद में",
    examplesIntro: "GehnaFrame के असली नतीजे। हर फ़ोटो एक साधारण मोबाइल फ़ोटो से शुरू हुई।",
    before: "पहले",
    after: "बाद में",
    ctaHeading: "अपने कलेक्शन की फ़ोटो बनाने के लिए तैयार हैं?",
    ctaBody: ({ trial, fromPack, freePhotos }: Pricing) =>
      trial
        ? `${trial.price} में ${trial.credits} फ़ोटो बनाकर देखिए (एक बार का भुगतान, कोई ऑटोपे नहीं), फिर ${fromPack} से क्रेडिट पैक खरीदिए। एक क्रेडिट = एक तैयार फ़ोटो, और क्रेडिट कभी खत्म (एक्सपायर) नहीं होते।`
        : `${freePhotos > 0 ? `आपकी पहली ${freePhotos} फ़ोटो मुफ़्त हैं (GehnaFrame वॉटरमार्क के साथ)। ` : ""}क्रेडिट पैक ${fromPack} से शुरू। एक क्रेडिट = एक तैयार फ़ोटो, और क्रेडिट कभी खत्म (एक्सपायर) नहीं होते।`,
    startCreating: "फ़ोटो बनाना शुरू करें",
    viewPacks: "क्रेडिट पैक देखें",
    toolName: "स्मार्टफ़ोन कैमरा",
  },
});
