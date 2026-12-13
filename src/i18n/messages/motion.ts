import { defineMessages } from "../define";

export const ribbonText = defineMessages({
  en: {
    title: "Every piece. Every style.",
    body: "From nose rings to mangalsutras: pick your jewellery type and see it in all six looks.",
    note: "AI-generated style samples.",
    sampleAlt: (piece: string, style: string) => `Sample: ${piece} in the ${style} style`,
  },
  hi: {
    title: "हर ज्वेलरी, हर स्टाइल।",
    body: "नथ से लेकर मंगलसूत्र तक: अपनी ज्वेलरी चुनिए और उसे छहों स्टाइल में देखिए।",
    note: "AI से बने स्टाइल के नमूने।",
    sampleAlt: (piece: string, style: string) => `नमूना: ${style} स्टाइल में ${piece}`,
  },
});
