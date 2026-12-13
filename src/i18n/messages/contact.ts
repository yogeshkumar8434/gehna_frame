import type { CONTACT_TOPICS, CUSTOM_ORDER_VOLUMES } from "@/lib/contact/schema";
import { defineMessages } from "../define";

type Topic = (typeof CONTACT_TOPICS)[number];
type Volume = (typeof CUSTOM_ORDER_VOLUMES)[number];

/**
 * /contact, /custom-order and their forms. The forms submit the English topic
 * and volume values (the schema checks them); only the visible labels change.
 */
export const contactText = defineMessages({
  en: {
    paused: {
      title: "Our enquiry form is paused for a short while.",
      before: "Please email us at ",
      after: " instead and we'll reply as usual.",
    },
    contact: {
      title: "Contact us",
      description: (email: string) => `Questions about GehnaFrame, pricing or your account? Write to us at ${email} or use the contact form.`,
      eyebrow: "Contact",
      h1Lead: "We'd love to ",
      h1Em: "hear from you.",
      intro:
        "Questions about GehnaFrame, credit packs and billing, a photo that didn't turn out right, or a partnership idea? Send us a note and a real person will reply.",
      emailDirect: "Email us directly",
      accountNote: "For anything about your account, write from the email you signed up with.",
    },
    customOrder: {
      title: "Custom & Bulk Jewellery Photography Orders",
      description:
        "Photographing hundreds of jewellery designs? Request a call for custom pricing, bulk orders and help getting your whole catalogue photographed with GehnaFrame.",
      eyebrow: "Custom order",
      h1Lead: "A big catalogue? ",
      h1Em: "Let's talk.",
      intro:
        "If you need more photos than our credit packs include, leave your number. We'll call you to understand your jewellery and share a custom quote.",
      points: [
        "Custom pricing for large monthly volumes",
        "Help choosing the right styles for your catalogue",
        "Ideal for wholesalers, manufacturers and multi-store brands",
        "A real person calls you back, with no obligation",
      ],
      preferEmail: "Prefer email? Write to ",
    },
    form: {
      name: "Your name",
      email: "Email",
      topic: "What is it about?",
      message: "Message",
      send: "Send message",
      sending: "Sending…",
      privacyBefore: "We use your details only to reply. See our ",
      privacyLink: "privacy policy",
      privacyAfter: ".",
      sentTitle: "Thank you, your message is on its way.",
      sentBody: "We'll reply to the email address you gave us as soon as we can.",
      topics: {
        "General question": "General question",
        "Pricing & billing": "Pricing & billing",
        "Technical help": "Technical help",
        Partnerships: "Partnerships",
        "Privacy request": "Privacy request",
      } satisfies Record<Topic, string>,
    },
    callForm: {
      phone: "Phone / WhatsApp number",
      business: "Business name",
      optional: "(optional)",
      volume: "How many photos do you need each month?",
      details: "Anything else?",
      detailsPlaceholder: "e.g. jewellery types, styles you like, when you need the photos",
      submit: "Request a call",
      privacyBefore: "We use your details only to contact you about your order. See our ",
      sentTitle: "Thank you, we've got your request.",
      sentBody: "Our team will call you soon to understand your catalogue and share a custom quote.",
      volumes: {
        "Under 100 photos": "Under 100 photos",
        "100–300 photos": "100–300 photos",
        "300–1,000 photos": "300–1,000 photos",
        "1,000+ photos": "1,000+ photos",
      } satisfies Record<Volume, string>,
    },
    /**
     * Shown instead of the server's English text on the Hindi pages. Null on
     * the English side means "show the server's message as it is".
     */
    errors: null as null | {
      name: string;
      email: string;
      topic: string;
      phone: string;
      messageShort: string;
      messageLong: string;
      paused: string;
      rateLimited: string;
      failed: string;
    },
  },
  hi: {
    paused: {
      title: "हमारा पूछताछ फ़ॉर्म कुछ समय के लिए बंद है।",
      before: "कृपया हमें ",
      after: " पर ईमेल करें, हम हमेशा की तरह जवाब देंगे।",
    },
    contact: {
      title: "संपर्क करें",
      description: (email: string) => `GehnaFrame, कीमत या अपने अकाउंट के बारे में कोई सवाल? हमें ${email} पर लिखें या संपर्क फ़ॉर्म भरें।`,
      eyebrow: "संपर्क",
      h1Lead: "हमें आपसे ",
      h1Em: "बात करके खुशी होगी।",
      intro:
        "GehnaFrame, क्रेडिट पैक और पेमेंट के बारे में सवाल, कोई फ़ोटो जो ठीक नहीं बनी, या साथ काम करने का कोई आइडिया? हमें लिखिए, हमारी टीम का कोई व्यक्ति खुद जवाब देगा।",
      emailDirect: "सीधे ईमेल करें",
      accountNote: "अपने अकाउंट से जुड़ी किसी भी बात के लिए उसी ईमेल से लिखें जिससे आपने साइन अप किया था।",
    },
    customOrder: {
      title: "कस्टम और बल्क ज्वेलरी फ़ोटोग्राफ़ी ऑर्डर",
      description:
        "सैकड़ों ज्वेलरी डिज़ाइनों की फ़ोटो चाहिए? कस्टम कीमत, बल्क ऑर्डर और पूरे कैटलॉग की फ़ोटो GehnaFrame से बनवाने में मदद के लिए कॉल की रिक्वेस्ट भेजें।",
      eyebrow: "कस्टम ऑर्डर",
      h1Lead: "बड़ा कैटलॉग है? ",
      h1Em: "चलिए बात करते हैं।",
      intro:
        "अगर आपको हमारे क्रेडिट पैक से ज़्यादा फ़ोटो चाहिए, तो अपना नंबर छोड़ दीजिए। हम आपको कॉल करके आपकी ज्वेलरी के बारे में समझेंगे और कस्टम कीमत बताएँगे।",
      points: [
        "हर महीने ज़्यादा फ़ोटो के लिए कस्टम कीमत",
        "आपके कैटलॉग के लिए सही स्टाइल चुनने में मदद",
        "होलसेलर, मैन्युफ़ैक्चरर और कई दुकानों वाले ब्रांड के लिए सही",
        "हमारी टीम का कोई व्यक्ति खुद कॉल करेगा, कोई बाध्यता नहीं",
      ],
      preferEmail: "ईमेल करना पसंद है? यहाँ लिखें: ",
    },
    form: {
      name: "आपका नाम",
      email: "ईमेल",
      topic: "किस बारे में है?",
      message: "संदेश",
      send: "संदेश भेजें",
      sending: "भेज रहे हैं…",
      privacyBefore: "हम आपकी जानकारी सिर्फ़ जवाब देने के लिए इस्तेमाल करते हैं। देखें हमारी ",
      privacyLink: "प्राइवेसी पॉलिसी",
      privacyAfter: "।",
      sentTitle: "धन्यवाद, आपका संदेश भेज दिया गया है।",
      sentBody: "हम जल्द से जल्द आपके दिए ईमेल पते पर जवाब देंगे।",
      topics: {
        "General question": "सामान्य सवाल",
        "Pricing & billing": "कीमत और पेमेंट",
        "Technical help": "तकनीकी मदद",
        Partnerships: "पार्टनरशिप",
        "Privacy request": "प्राइवेसी से जुड़ी रिक्वेस्ट",
      },
    },
    callForm: {
      phone: "फ़ोन / WhatsApp नंबर",
      business: "बिज़नेस का नाम",
      optional: "(ज़रूरी नहीं)",
      volume: "आपको हर महीने कितनी फ़ोटो चाहिए?",
      details: "कुछ और बताना है?",
      detailsPlaceholder: "जैसे ज्वेलरी के टाइप, पसंदीदा स्टाइल, फ़ोटो कब तक चाहिए",
      submit: "कॉल की रिक्वेस्ट भेजें",
      privacyBefore: "हम आपकी जानकारी सिर्फ़ आपके ऑर्डर के बारे में संपर्क करने के लिए इस्तेमाल करते हैं। देखें हमारी ",
      sentTitle: "धन्यवाद, आपकी रिक्वेस्ट हमें मिल गई है।",
      sentBody: "हमारी टीम जल्द ही आपको कॉल करके आपके कैटलॉग के बारे में समझेगी और कस्टम कीमत बताएगी।",
      volumes: {
        "Under 100 photos": "100 से कम फ़ोटो",
        "100–300 photos": "100–300 फ़ोटो",
        "300–1,000 photos": "300–1,000 फ़ोटो",
        "1,000+ photos": "1,000 से ज़्यादा फ़ोटो",
      },
    },
    errors: {
      name: "कृपया अपना नाम लिखें।",
      email: "कृपया सही ईमेल पता लिखें।",
      topic: "कृपया एक विषय चुनें।",
      phone: "कृपया सही फ़ोन नंबर लिखें, जैसे +91 98765 43210, ताकि हम आपको कॉल कर सकें।",
      messageShort: "कृपया थोड़ा और लिखें (कम से कम 10 अक्षर)।",
      messageLong: "कृपया अपना संदेश 4,000 अक्षरों से छोटा रखें।",
      paused: "हमारा पूछताछ फ़ॉर्म कुछ समय के लिए बंद है। कृपया हमें ईमेल करें:",
      rateLimited: "आप पहले ही कई संदेश भेज चुके हैं। कृपया एक घंटे बाद फिर कोशिश करें, या हमें सीधे ईमेल करें:",
      failed: "अभी आपका संदेश नहीं भेजा जा सका। कृपया हमें ईमेल करें:",
    },
  },
});
