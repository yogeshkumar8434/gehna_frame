import { defineMessages } from "../define";

/** Shared text of the policy pages (src/components/legal/LegalPage.tsx). */
export const legalText = defineMessages({
  en: {
    eyebrow: "Legal",
    lastUpdated: (date: string) => `Last updated: ${date}`,
    atAGlance: "At a glance",
    contents: "Contents",
    /** Shown only on translations; the English text is the original. */
    englishPrevails: null as null | { before: string; link: string; after: string },
  },
  hi: {
    eyebrow: "कानूनी जानकारी",
    lastUpdated: (date: string) => `आख़िरी बदलाव: ${date}`,
    atAGlance: "संक्षेप में",
    contents: "विषय-सूची",
    englishPrevails: {
      before: "यह पॉलिसी का हिंदी अनुवाद है, ताकि इसे समझना आसान हो। अगर हिंदी और ",
      link: "अंग्रेज़ी वर्ज़न",
      after: " में कोई फ़र्क़ हो, तो अंग्रेज़ी वर्ज़न ही मान्य होगा।",
    },
  },
});
