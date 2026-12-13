import { defineMessages } from "../define";

/**
 * Home page text used by Client Components (the before/after slider and the
 * studio walkthrough). Kept apart from ./home.ts so the browser only downloads
 * these few strings, not the whole page's text.
 */
export const homeDemoText = defineMessages({
  en: {
    slider: {
      before: "Before",
      after: "After",
      chooseExample: "Choose an example",
      label: "Before and after comparison",
      valueText: (percent: number) => `${percent}% of the generated image visible`,
    },
    demo: {
      scenes: [
        { title: "Jewellery type", caption: "Choose what you're photographing: earrings, necklace, ring and more." },
        { title: "Style & size", caption: "Pick a photography style and the photo size you need." },
        { title: "Upload", caption: "Upload one clear phone photo of your piece." },
        { title: "Create", caption: "GehnaFrame creates your photoshoot. Compare and download." },
      ] as { title: string; caption: string }[],
      stepOf: (step: number, total: number, title: string) => `Step ${step} of ${total}: ${title}`,
      back: "Back",
      credits: (count: number) => `${count} credits`,
      pause: "Pause walkthrough",
      play: "Play walkthrough",
      sidebar: {
        studio: "Jewellery studio",
        dashboard: "Dashboard",
        create: "Create photo",
        photos: "My photos",
        credits: "Credits",
        shop: "Priya’s Jewels",
      },
      typeTitle: "What are you photographing?",
      styleTitle: "Style & size",
      photoStyle: "Photo style",
      photoSize: "Photo size",
      uploadTitle: "Upload your photo",
      uploadOk: "Looks good: clear and well lit",
      reviewTitle: "Review & create",
      rowJewellery: "Jewellery",
      rowStyle: "Style",
      rowSize: "Size",
      rowCost: "Cost",
      oneCredit: "1 credit",
      download: "Download",
      creating: "Creating…",
      done: "Done",
    },
  },
  hi: {
    slider: {
      before: "पहले",
      after: "बाद में",
      chooseExample: "कोई उदाहरण चुनें",
      label: "पहले और बाद की तुलना",
      valueText: (percent: number) => `नई फ़ोटो का ${percent}% हिस्सा दिख रहा है`,
    },
    demo: {
      scenes: [
        { title: "ज्वेलरी का प्रकार", caption: "चुनिए कि किसकी फ़ोटो बनानी है: ईयररिंग, हार, अंगूठी और भी बहुत कुछ।" },
        { title: "स्टाइल और साइज़", caption: "फ़ोटो स्टाइल और अपनी ज़रूरत का फ़ोटो साइज़ चुनिए।" },
        { title: "अपलोड", caption: "अपनी ज्वेलरी की एक साफ़ मोबाइल फ़ोटो अपलोड कीजिए।" },
        { title: "फ़ोटो बनाएँ", caption: "GehnaFrame आपका फ़ोटोशूट बनाता है। मिलाकर देखिए और डाउनलोड कीजिए।" },
      ],
      stepOf: (step: number, total: number, title: string) => `स्टेप ${step} (${total} में से): ${title}`,
      back: "वापस",
      credits: (count: number) => `${count} क्रेडिट`,
      pause: "डेमो रोकें",
      play: "डेमो चलाएँ",
      sidebar: {
        studio: "ज्वेलरी स्टूडियो",
        dashboard: "डैशबोर्ड",
        create: "फ़ोटो बनाएँ",
        photos: "मेरी फ़ोटो",
        credits: "क्रेडिट",
        shop: "प्रिया ज्वेलर्स",
      },
      typeTitle: "किसकी फ़ोटो बनानी है?",
      styleTitle: "स्टाइल और साइज़",
      photoStyle: "फ़ोटो स्टाइल",
      photoSize: "फ़ोटो साइज़",
      uploadTitle: "अपनी फ़ोटो अपलोड करें",
      uploadOk: "फ़ोटो ठीक है: साफ़ और अच्छी रोशनी में",
      reviewTitle: "जाँचें और बनाएँ",
      rowJewellery: "ज्वेलरी",
      rowStyle: "स्टाइल",
      rowSize: "साइज़",
      rowCost: "खर्च",
      oneCredit: "1 क्रेडिट",
      download: "डाउनलोड",
      creating: "बन रही है…",
      done: "तैयार",
    },
  },
});
