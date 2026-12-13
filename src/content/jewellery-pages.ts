import type { Locale } from "@/i18n/config";
import type { StyleId } from "@/lib/agent/photography-styles";
import { showcasePairs, type ShowcaseId, type ShowcasePair } from "./media";

/**
 * One SEO landing page per jewellery type: /ai-jewellery-photoshoot/<slug>,
 * with a Hindi version at /hi/ai-jewellery-photoshoot/<slug> (`hi`).
 * Only claim what the product does today; examples are real GehnaFrame results.
 */
export type JewelleryPageText = {
  /** Short name used in lists and breadcrumbs. */
  name: string;
  /** The name as used inside a heading ("Best styles for …"), when it differs (Hindi oblique case). */
  inHeading?: string;
  /** <title> (brand is appended by the layout template). */
  title: string;
  description: string;
  h1: string;
  intro: string;
  tips: string[];
  faqs: { q: string; a: string }[];
  /** Label of the main "create" button. */
  cta: string;
};

export type JewelleryPage = JewelleryPageText & {
  slug: string;
  exampleId: ShowcaseId;
  example: ShowcasePair;
  /** Styles that flatter this type most, best first. */
  styles: StyleId[];
  hi: JewelleryPageText;
};

export const JEWELLERY_PAGES: JewelleryPage[] = [
  {
    slug: "necklace",
    name: "Necklaces & chokers",
    title: "AI Necklace Photoshoot: Model Photos of Necklaces & Chokers",
    description:
      "Turn a phone photo of a necklace, choker or haar into a professional model photograph in about a minute. Kundan, polki, temple and diamond necklaces.",
    h1: "AI photoshoots for necklaces, chokers and haars",
    intro:
      "Necklaces sell when customers can see how they sit on the neckline. Upload one clear phone photo and GehnaFrame places the same piece on a model. It is framed at the collarbone, lit for the metal and stones, and styled to suit the design.",
    exampleId: "choker",
    example: showcasePairs.choker,
    styles: ["royal_rajasthan", "bridal_heritage", "cinematic_luxury"],
    tips: [
      "Lay the necklace flat and open so the full shape is visible.",
      "Photograph the front of the piece, with the clasp out of view.",
      "Daylight near a window shows kundan and polki stones best.",
    ],
    faqs: [
      {
        q: "Can I photograph a heavy bridal necklace set?",
        a: "Yes. Upload one necklace or one matching set per photo. Choose Bridal Heritage or Royal Rajasthan for wedding pieces.",
      },
      {
        q: "Will the stones and design change?",
        a: "GehnaFrame is instructed to keep the design, stones, metal colour and proportions the same. You see every result beside your original before downloading.",
      },
    ],
    cta: "Create a necklace photo",
    hi: {
      name: "हार और चोकर",
      title: "AI हार फ़ोटोशूट: हार और चोकर की मॉडल वाली फ़ोटो",
      description: "हार, चोकर या रानी हार की मोबाइल फ़ोटो को लगभग एक मिनट में प्रोफ़ेशनल मॉडल फ़ोटो में बदलें। कुंदन, पोल्की, टेंपल और डायमंड हार के लिए।",
      h1: "हार, चोकर और रानी हार के लिए AI फ़ोटोशूट",
      intro: "ग्राहक हार तभी खरीदते हैं जब वे देख पाएँ कि वह गले पर कैसा लगता है। एक साफ़ मोबाइल फ़ोटो अपलोड कीजिए और GehnaFrame वही पीस मॉडल पर दिखाता है: गले के पास फ़्रेम, धातु और पत्थरों के हिसाब से रोशनी, और डिज़ाइन के मुताबिक़ स्टाइलिंग।",
      tips: [
        "हार को खोलकर सीधा रखें ताकि पूरा आकार दिखे।",
        "पीस का आगे वाला हिस्सा खींचें, हुक (क्लैस्प) नज़र से बाहर रखें।",
        "खिड़की के पास की दिन की रोशनी में कुंदन और पोल्की के पत्थर सबसे अच्छे दिखते हैं।",
      ],
      faqs: [
        { q: "क्या मैं भारी ब्राइडल हार सेट की फ़ोटो बना सकता हूँ?", a: "हाँ। एक फ़ोटो में एक हार या एक मैचिंग सेट अपलोड करें। शादी वाली ज्वेलरी के लिए ब्राइडल हेरिटेज या रॉयल राजस्थान स्टाइल चुनें।" },
        { q: "क्या पत्थर और डिज़ाइन बदल जाएँगे?", a: "GehnaFrame को निर्देश है कि डिज़ाइन, पत्थर, धातु का रंग और आकार वैसे ही रहें। डाउनलोड से पहले हर नतीजा आपकी असली फ़ोटो के बगल में दिखता है।" },
      ],
      cta: "हार की फ़ोटो बनाएँ",
    },
  },
  {
    slug: "earrings",
    name: "Earrings & jhumkas",
    title: "AI Earring Photoshoot: Jhumka, Stud & Drop Earring Photos",
    description:
      "Create model photographs of jhumkas, studs, chandbalis and drop earrings from one phone photo. Studio-quality earring photos for your online store.",
    h1: "AI photoshoots for earrings and jhumkas",
    intro:
      "Earrings are small, so details matter. GehnaFrame studies your photo, then frames a close-up on the ear and jawline so the jhumka, chandbali or stud is the clear focus, with lighting that shows off the metalwork and stones.",
    exampleId: "jhumkaRoyal",
    example: showcasePairs.jhumkaRoyal,
    styles: ["royal_rajasthan", "bridal_heritage", "modern_elegant"],
    tips: [
      "Photograph one earring or the pair side by side, front facing.",
      "Keep the whole drop in frame. Don't crop the bottom of a jhumka.",
      "Hold the earring still and tap to focus before taking the photo.",
    ],
    faqs: [
      {
        q: "Can I upload a photo of earrings held in my hand?",
        a: "Yes. Many of our examples started as a photo of earrings held in a palm inside a shop. Make sure the earring itself is sharp and well lit.",
      },
      {
        q: "Does it work for small diamond studs?",
        a: "Yes. Modern Elegant and Signature Product Studio work well for studs and small pieces.",
      },
    ],
    cta: "Create an earring photo",
    hi: {
      name: "ईयररिंग और झुमके",
      inHeading: "ईयररिंग और झुमकों",
      title: "AI ईयररिंग फ़ोटोशूट: झुमके, टॉप्स और लटकन ईयररिंग की फ़ोटो",
      description: "एक मोबाइल फ़ोटो से झुमके, टॉप्स, चांदबाली और लटकन ईयररिंग की मॉडल वाली फ़ोटो बनाएँ। आपके ऑनलाइन स्टोर के लिए स्टूडियो जैसी ईयररिंग फ़ोटो।",
      h1: "ईयररिंग और झुमकों के लिए AI फ़ोटोशूट",
      intro: "ईयररिंग छोटे होते हैं, इसलिए बारीकियाँ मायने रखती हैं। GehnaFrame आपकी फ़ोटो को समझकर कान और जबड़े का क्लोज़-अप बनाता है, ताकि झुमका, चांदबाली या टॉप्स ही सबसे आगे दिखें, और रोशनी ऐसी हो कि धातु का काम और पत्थर चमकें।",
      tips: [
        "एक ईयररिंग या जोड़ी को अगल-बगल रखकर, सामने से फ़ोटो लें।",
        "पूरी लटकन फ़्रेम में रखें। झुमके का निचला हिस्सा न कटे।",
        "ईयररिंग को स्थिर रखें और फ़ोटो लेने से पहले उस पर टैप करके फ़ोकस करें।",
      ],
      faqs: [
        { q: "क्या मैं हाथ में पकड़े ईयररिंग की फ़ोटो अपलोड कर सकता हूँ?", a: "हाँ। हमारे कई उदाहरण दुकान के अंदर हथेली पर रखे ईयररिंग की फ़ोटो से ही शुरू हुए। बस ध्यान रखें कि ईयररिंग साफ़ और अच्छी रोशनी में हो।" },
        { q: "क्या यह छोटे डायमंड टॉप्स के लिए काम करता है?", a: "हाँ। टॉप्स और छोटे पीस के लिए मॉडर्न एलिगेंट और सिग्नेचर प्रोडक्ट स्टूडियो स्टाइल अच्छे रहते हैं।" },
      ],
      cta: "ईयररिंग की फ़ोटो बनाएँ",
    },
  },
  {
    slug: "rings",
    name: "Rings",
    title: "AI Ring Photography: Professional Ring Photos from Your Phone",
    description:
      "Turn a phone photo of a ring into a professional product or model photograph. Solitaire, engagement, cocktail and gold rings, ready for your online store.",
    h1: "AI photography for rings",
    intro:
      "Rings are hard to photograph well: reflections, tiny stones and fingerprints all show. GehnaFrame takes one clear phone photo and creates a clean studio product shot or an on-hand photograph that shows the setting and stone.",
    exampleId: "ring",
    example: showcasePairs.ring,
    styles: ["signature_studio", "modern_elegant", "quiet_luxury"],
    tips: [
      "Wipe the ring before photographing it to remove fingerprints.",
      "Show the ring from the front, with the stone facing the camera.",
      "Avoid strong flash. Soft daylight shows diamonds best.",
    ],
    faqs: [
      {
        q: "Can I get a photo without a model?",
        a: "Yes. Signature Product Studio creates a product-only photograph with no model, ideal for showing the stone setting.",
      },
      {
        q: "What about engagement and solitaire rings?",
        a: "They work well. Choose Signature Product Studio for a product shot or Modern Elegant for an on-hand look.",
      },
    ],
    cta: "Create a ring photo",
    hi: {
      name: "अंगूठियाँ",
      inHeading: "अंगूठियों",
      title: "AI अंगूठी फ़ोटोग्राफ़ी: मोबाइल से प्रोफ़ेशनल अंगूठी फ़ोटो",
      description: "अंगूठी की मोबाइल फ़ोटो को प्रोफ़ेशनल प्रोडक्ट या मॉडल फ़ोटो में बदलें। सॉलिटेयर, सगाई, कॉकटेल और गोल्ड अंगूठियाँ, आपके ऑनलाइन स्टोर के लिए तैयार।",
      h1: "अंगूठियों के लिए AI फ़ोटोग्राफ़ी",
      intro: "अंगूठी की अच्छी फ़ोटो खींचना मुश्किल है: चमक, छोटे पत्थर और उंगलियों के निशान सब दिख जाते हैं। GehnaFrame एक साफ़ मोबाइल फ़ोटो से साफ़ स्टूडियो प्रोडक्ट फ़ोटो या हाथ पर पहनी अंगूठी की फ़ोटो बनाता है, जिसमें सेटिंग और पत्थर साफ़ दिखें।",
      tips: [
        "फ़ोटो लेने से पहले अंगूठी पोंछ लें ताकि उंगलियों के निशान न रहें।",
        "अंगूठी सामने से दिखाएँ, पत्थर कैमरे की तरफ़ हो।",
        "तेज़ फ़्लैश से बचें। हल्की दिन की रोशनी में डायमंड सबसे अच्छे दिखते हैं।",
      ],
      faqs: [
        { q: "क्या मुझे बिना मॉडल वाली फ़ोटो मिल सकती है?", a: "हाँ। सिग्नेचर प्रोडक्ट स्टूडियो बिना मॉडल की, सिर्फ़ प्रोडक्ट वाली फ़ोटो बनाता है, जो पत्थर की सेटिंग दिखाने के लिए बढ़िया है।" },
        { q: "सगाई और सॉलिटेयर अंगूठियों का क्या?", a: "ये अच्छी बनती हैं। प्रोडक्ट फ़ोटो के लिए सिग्नेचर प्रोडक्ट स्टूडियो या हाथ पर पहनी फ़ोटो के लिए मॉडर्न एलिगेंट चुनें।" },
      ],
      cta: "अंगूठी की फ़ोटो बनाएँ",
    },
  },
  {
    slug: "bangles",
    name: "Bangles & kadas",
    title: "AI Bangle Photoshoot: Model Photos of Bangles & Kadas",
    description:
      "Create model photographs of gold bangles, kadas and bracelets from one phone photo. Wrist and hand shots styled for Indian jewellery.",
    h1: "AI photoshoots for bangles, kadas and bracelets",
    intro:
      "Bangles look best on a wrist. GehnaFrame turns a photo of your bangles or kadas, even one taken on a shop counter, into a styled wrist photograph, keeping the engraving, width and finish of the piece.",
    exampleId: "kada",
    example: showcasePairs.kada,
    styles: ["royal_rajasthan", "bridal_heritage", "modern_elegant"],
    tips: [
      "Stand bangles upright or lay them flat so the design is visible.",
      "Photograph a set together if you sell them as a set.",
      "Move receipts and other items out of the frame when you can.",
    ],
    faqs: [
      {
        q: "Can I photograph a set of bangles?",
        a: "Yes. Upload the set together in one photo, and GehnaFrame keeps it as a set.",
      },
      {
        q: "My photo has a cluttered counter behind it. Is that OK?",
        a: "Yes, as long as the bangles are clear and in focus. Our kada example was photographed next to a calculator and receipt book.",
      },
    ],
    cta: "Create a bangle photo",
    hi: {
      name: "चूड़ियाँ और कड़े",
      inHeading: "चूड़ियों और कड़ों",
      title: "AI चूड़ी फ़ोटोशूट: चूड़ियों और कड़ों की मॉडल वाली फ़ोटो",
      description: "एक मोबाइल फ़ोटो से गोल्ड चूड़ियों, कड़ों और ब्रेसलेट की मॉडल वाली फ़ोटो बनाएँ। भारतीय ज्वेलरी के हिसाब से कलाई और हाथ की फ़ोटो।",
      h1: "चूड़ियों, कड़ों और ब्रेसलेट के लिए AI फ़ोटोशूट",
      intro: "चूड़ियाँ कलाई पर सबसे सुंदर लगती हैं। GehnaFrame आपकी चूड़ियों या कड़ों की फ़ोटो को, चाहे वह दुकान के काउंटर पर खींची गई हो, कलाई वाली स्टाइल की गई फ़ोटो में बदल देता है, और पीस की नक्काशी, चौड़ाई और फ़िनिश वैसी ही रखता है।",
      tips: [
        "चूड़ियों को खड़ा रखें या सीधा लिटाएँ ताकि डिज़ाइन दिखे।",
        "अगर सेट में बेचते हैं तो पूरे सेट की फ़ोटो एक साथ लें।",
        "हो सके तो रसीद और दूसरी चीज़ें फ़्रेम से हटा दें।",
      ],
      faqs: [
        { q: "क्या मैं चूड़ियों के सेट की फ़ोटो बना सकता हूँ?", a: "हाँ। पूरा सेट एक ही फ़ोटो में अपलोड करें, GehnaFrame उसे सेट की तरह ही रखता है।" },
        { q: "मेरी फ़ोटो में पीछे काउंटर पर सामान बिखरा है। क्या चलेगा?", a: "हाँ, बस चूड़ियाँ साफ़ और फ़ोकस में हों। हमारे कड़े वाले उदाहरण की फ़ोटो कैलकुलेटर और रसीद बुक के पास खींची गई थी।" },
      ],
      cta: "चूड़ी की फ़ोटो बनाएँ",
    },
  },
  {
    slug: "pendants",
    name: "Pendants & chains",
    title: "AI Pendant Photoshoot: Model Photos of Pendants & Chains",
    description:
      "Turn a phone photo of a pendant or chain into a model photograph in about a minute. Gold, diamond and gemstone pendants for your online store.",
    h1: "AI photoshoots for pendants and chains",
    intro:
      "A pendant needs to be shown at the right length and scale. GehnaFrame places your pendant on a model at the collarbone, in soft natural or studio light, so customers can picture wearing it.",
    exampleId: "pendant",
    example: showcasePairs.pendant,
    styles: ["quiet_luxury", "modern_elegant", "signature_studio"],
    tips: [
      "Let the pendant hang or lay it flat with the chain visible.",
      "Keep the pendant's front facing the camera.",
      "Natural daylight shows gemstone colour most accurately.",
    ],
    faqs: [
      {
        q: "Does the chain stay the same?",
        a: "GehnaFrame is instructed to keep the pendant and chain design unchanged. Always compare the result with your original before downloading.",
      },
      {
        q: "Which style suits everyday pendants?",
        a: "Quiet Luxury Lifestyle and Modern Elegant suit everyday and lightweight pieces.",
      },
    ],
    cta: "Create a pendant photo",
    hi: {
      name: "पेंडेंट और चेन",
      title: "AI पेंडेंट फ़ोटोशूट: पेंडेंट और चेन की मॉडल वाली फ़ोटो",
      description: "पेंडेंट या चेन की मोबाइल फ़ोटो को लगभग एक मिनट में मॉडल वाली फ़ोटो में बदलें। गोल्ड, डायमंड और रंगीन पत्थर वाले पेंडेंट, आपके ऑनलाइन स्टोर के लिए।",
      h1: "पेंडेंट और चेन के लिए AI फ़ोटोशूट",
      intro: "पेंडेंट को सही लंबाई और साइज़ में दिखाना ज़रूरी है। GehnaFrame आपका पेंडेंट मॉडल के गले पर, हल्की नेचुरल या स्टूडियो रोशनी में दिखाता है, ताकि ग्राहक सोच सकें कि पहनकर कैसा लगेगा।",
      tips: [
        "पेंडेंट को लटकने दें या चेन दिखाते हुए सीधा रखें।",
        "पेंडेंट का आगे वाला हिस्सा कैमरे की तरफ़ रखें।",
        "दिन की नेचुरल रोशनी में पत्थर का रंग सबसे सही दिखता है।",
      ],
      faqs: [
        { q: "क्या चेन वैसी ही रहती है?", a: "GehnaFrame को निर्देश है कि पेंडेंट और चेन का डिज़ाइन न बदले। डाउनलोड से पहले नतीजे को हमेशा अपनी असली फ़ोटो से मिलाएँ।" },
        { q: "रोज़ पहनने वाले पेंडेंट के लिए कौन-सा स्टाइल ठीक है?", a: "रोज़ पहनने वाले और हल्के पीस के लिए क्वाइट लग्ज़री लाइफ़स्टाइल और मॉडर्न एलिगेंट अच्छे रहते हैं।" },
      ],
      cta: "पेंडेंट की फ़ोटो बनाएँ",
    },
  },
  {
    slug: "bridal-jewellery",
    name: "Bridal jewellery",
    title: "AI Bridal Jewellery Photoshoot: Wedding Jewellery Photos",
    description:
      "Create bridal model photographs of wedding jewellery, from kundan sets to jhumkas and maang tikkas, using a single phone photo. Ready for the wedding season.",
    h1: "AI photoshoots for bridal jewellery",
    intro:
      "Wedding season is when jewellers need the most photos, fastest. GehnaFrame's Bridal Heritage style places your piece on a bride in red and gold with marigolds and festive light, without booking a model, makeup artist or studio.",
    exampleId: "jhumka",
    example: showcasePairs.jhumka,
    styles: ["bridal_heritage", "royal_rajasthan", "cinematic_luxury"],
    tips: [
      "Photograph each piece of a bridal set separately for the clearest results.",
      "Make sure stones and meenakari colours are lit evenly.",
      "Create new photos ahead of Dhanteras, Diwali and the wedding season.",
    ],
    faqs: [
      {
        q: "Which bridal pieces are supported?",
        a: "Necklaces and chokers, earrings and jhumkas, maang tikkas, nose rings, bangles and kadas, and other wearable pieces.",
      },
      {
        q: "Can I use these photos on Instagram and WhatsApp?",
        a: "Yes. Download the finished photo and share it wherever you sell. Make sure it represents the product accurately.",
      },
    ],
    cta: "Create a bridal photo",
    hi: {
      name: "ब्राइडल ज्वेलरी",
      title: "AI ब्राइडल ज्वेलरी फ़ोटोशूट: शादी की ज्वेलरी की फ़ोटो",
      description: "सिर्फ़ एक मोबाइल फ़ोटो से शादी की ज्वेलरी की दुल्हन वाली मॉडल फ़ोटो बनाएँ, कुंदन सेट से लेकर झुमके और मांग टीका तक। शादी के सीज़न के लिए तैयार।",
      h1: "ब्राइडल ज्वेलरी के लिए AI फ़ोटोशूट",
      intro: "शादी के सीज़न में ज्वेलर्स को सबसे ज़्यादा फ़ोटो, सबसे जल्दी चाहिए होती हैं। GehnaFrame का ब्राइडल हेरिटेज स्टाइल आपका पीस लाल-सुनहरे जोड़े में दुल्हन पर, गेंदे के फूलों और त्योहार जैसी रोशनी के साथ दिखाता है, बिना मॉडल, मेकअप आर्टिस्ट या स्टूडियो बुक किए।",
      tips: [
        "सबसे साफ़ नतीजों के लिए ब्राइडल सेट के हर पीस की अलग फ़ोटो लें।",
        "ध्यान रखें कि पत्थरों और मीनाकारी के रंगों पर बराबर रोशनी हो।",
        "धनतेरस, दिवाली और शादी के सीज़न से पहले नई फ़ोटो बना लें।",
      ],
      faqs: [
        { q: "कौन-से ब्राइडल पीस बनते हैं?", a: "हार और चोकर, ईयररिंग और झुमके, मांग टीका, नथ, चूड़ियाँ और कड़े, और पहनी जाने वाली दूसरी ज्वेलरी।" },
        { q: "क्या मैं ये फ़ोटो Instagram और WhatsApp पर इस्तेमाल कर सकता हूँ?", a: "हाँ। तैयार फ़ोटो डाउनलोड करें और जहाँ भी बेचते हैं वहाँ शेयर करें। बस ध्यान रखें कि फ़ोटो प्रोडक्ट को सही-सही दिखाए।" },
      ],
      cta: "ब्राइडल फ़ोटो बनाएँ",
    },
  },
];

export function findJewelleryPage(slug: string): JewelleryPage | undefined {
  return JEWELLERY_PAGES.find((page) => page.slug === slug);
}

/** The page's text in `locale`. */
export function jewelleryPageText(page: JewelleryPage, locale: Locale): JewelleryPageText {
  return locale === "hi" ? page.hi : page;
}
