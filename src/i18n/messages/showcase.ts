import type { ShowcaseId } from "@/content/media";
import type { StyleId } from "@/lib/agent/photography-styles";
import { defineMessages } from "../define";

/**
 * Captions and alt text for the real before/after examples (src/content/media.ts)
 * and the style preview images (src/content/style-previews.ts), per language.
 * The English side mirrors those files; keep them in step when images change.
 */

type PairText = { piece: string; style: string; before: string; after: string };

export const showcaseText = defineMessages({
  en: {
    pairs: {
      jhumka: {
        piece: "Temple jhumkas",
        style: "Bridal Heritage",
        before: "Phone photo of a pair of antique-gold temple jhumka earrings held in an open palm inside a busy jewellery shop.",
        after: "The same temple jhumka, with red and green stones and pearl drops, worn by a model in a maroon and gold outfit, in warm festive light.",
      },
      jhumkaRoyal: {
        piece: "Temple jhumkas",
        style: "Royal Rajasthan",
        before: "Phone photo of a pair of antique-gold temple jhumka earrings held in an open palm inside a busy jewellery shop.",
        after: "The same temple jhumka worn by a model in a gold-bordered silk saree, in warm late-afternoon light with a carved arch shadow behind.",
      },
      ring: {
        piece: "Solitaire ring",
        style: "Signature Product Studio",
        before: "Phone photo of a gold solitaire ring held between finger and thumb above a cluttered jeweller's workbench.",
        after: "The same gold solitaire ring standing upright on a deep blue studio surface, lit to show the diamond and claw setting.",
      },
      choker: {
        piece: "Kundan choker",
        style: "Cinematic High Jewellery",
        before: "Phone photo of a kundan choker with emerald-green drops lying on a maroon velvet board on a shop counter, price tag attached.",
        after: "The same kundan choker worn at the collarbone with a navy velvet neckline, in dramatic low-key light.",
      },
      kada: {
        piece: "Gold kadas",
        style: "Royal Rajasthan",
        before: "Phone photo of two engraved gold kada bangles on a scratched glass shop counter beside a calculator and receipt book.",
        after: "The same engraved gold kadas worn on a hennaed wrist against warm sandstone arches.",
      },
      pendant: {
        piece: "Emerald pendant",
        style: "Quiet Luxury Lifestyle",
        before: "Phone photo of a gold chain with an emerald teardrop pendant dangling from fingers above a cluttered kitchen counter.",
        after: "The same emerald teardrop pendant resting on the collarbone above an open linen shirt, in soft natural light.",
      },
      studs: {
        piece: "Diamond cluster studs",
        style: "Modern Elegant",
        before: "Phone photo of diamond cluster stud earrings in a plastic pouch on an office desk.",
        after: "The same diamond cluster stud worn on the earlobe of a model in an ivory high-neck top, against a soft neutral background.",
      },
    } satisfies Record<ShowcaseId, PairText>,
    styleAlts: {
      modern_elegant: "Example: woman in an ivory top wearing gold pearl drop earrings against a soft neutral backdrop",
      royal_rajasthan: "Example: woman in a maroon silk saree wearing a gold kundan choker in front of a carved sandstone arch",
      bridal_heritage: "Example: smiling bride in a red and gold lehenga wearing a polki necklace and earrings, marigolds behind",
      cinematic_luxury: "Example: woman in black wearing a diamond and emerald necklace lit dramatically against a dark background",
      quiet_luxury: "Example: hand wearing a fine gold ring and bracelet resting on linen beside a sunny window",
      signature_studio: "Example: gold solitaire ring photographed on a dark stone, no model",
    } satisfies Record<StyleId, string>,
  },
  hi: {
    pairs: {
      jhumka: {
        piece: "टेंपल झुमके",
        style: "ब्राइडल हेरिटेज",
        before: "मोबाइल फ़ोटो: भीड़ वाली ज्वेलरी दुकान में खुली हथेली पर रखे एंटीक गोल्ड टेंपल झुमकों की जोड़ी।",
        after: "वही टेंपल झुमका, लाल-हरे पत्थरों और मोती की लटकन के साथ, मरून और सुनहरे कपड़ों में मॉडल ने पहना है, त्योहार जैसी गर्म रोशनी में।",
      },
      jhumkaRoyal: {
        piece: "टेंपल झुमके",
        style: "रॉयल राजस्थान",
        before: "मोबाइल फ़ोटो: भीड़ वाली ज्वेलरी दुकान में खुली हथेली पर रखे एंटीक गोल्ड टेंपल झुमकों की जोड़ी।",
        after: "वही टेंपल झुमका, सुनहरे बॉर्डर वाली रेशमी साड़ी में मॉडल ने पहना है, शाम की गर्म रोशनी में, पीछे नक्काशीदार मेहराब की परछाई।",
      },
      ring: {
        piece: "सॉलिटेयर अंगूठी",
        style: "सिग्नेचर प्रोडक्ट स्टूडियो",
        before: "मोबाइल फ़ोटो: बिखरी हुई कारीगर की टेबल के ऊपर उंगलियों में पकड़ी गोल्ड सॉलिटेयर अंगूठी।",
        after: "वही गोल्ड सॉलिटेयर अंगूठी गहरे नीले स्टूडियो बैकग्राउंड पर खड़ी है, रोशनी में डायमंड और उसकी सेटिंग साफ़ दिखती है।",
      },
      choker: {
        piece: "कुंदन चोकर",
        style: "सिनेमैटिक हाई ज्वेलरी",
        before: "मोबाइल फ़ोटो: दुकान के काउंटर पर मरून वेलवेट बोर्ड पर रखा पन्ना-हरी लटकन वाला कुंदन चोकर, साथ में प्राइस टैग।",
        after: "वही कुंदन चोकर गले पर पहना हुआ, नेवी वेलवेट कपड़े के साथ, गहरी नाटकीय रोशनी में।",
      },
      kada: {
        piece: "गोल्ड कड़े",
        style: "रॉयल राजस्थान",
        before: "मोबाइल फ़ोटो: दुकान के घिसे हुए कांच के काउंटर पर कैलकुलेटर और रसीद बुक के पास रखे दो नक्काशीदार गोल्ड कड़े।",
        after: "वही नक्काशीदार गोल्ड कड़े मेहंदी लगी कलाई पर, पीछे बलुआ पत्थर की गर्म रंग वाली मेहराबें।",
      },
      pendant: {
        piece: "पन्ना पेंडेंट",
        style: "क्वाइट लग्ज़री लाइफ़स्टाइल",
        before: "मोबाइल फ़ोटो: बिखरे हुए किचन काउंटर के ऊपर उंगलियों से लटकती गोल्ड चेन और पन्ने का बूंद जैसा पेंडेंट।",
        after: "वही पन्ने का पेंडेंट खुली लिनन शर्ट के ऊपर गले पर, हल्की नेचुरल रोशनी में।",
      },
      studs: {
        piece: "डायमंड क्लस्टर टॉप्स",
        style: "मॉडर्न एलिगेंट",
        before: "मोबाइल फ़ोटो: ऑफ़िस डेस्क पर प्लास्टिक पाउच में रखे डायमंड क्लस्टर टॉप्स।",
        after: "वही डायमंड क्लस्टर टॉप्स आइवरी हाई-नेक टॉप पहनी मॉडल के कान पर, हल्के न्यूट्रल बैकग्राउंड के सामने।",
      },
    },
    styleAlts: {
      modern_elegant: "उदाहरण: आइवरी टॉप में महिला, गोल्ड और मोती वाले लटकन ईयररिंग पहने, हल्के न्यूट्रल बैकग्राउंड के सामने",
      royal_rajasthan: "उदाहरण: मरून रेशमी साड़ी में महिला, गोल्ड कुंदन चोकर पहने, नक्काशीदार बलुआ पत्थर की मेहराब के सामने",
      bridal_heritage: "उदाहरण: लाल-सुनहरे लहंगे में मुस्कुराती दुल्हन, पोल्की हार और ईयररिंग पहने, पीछे गेंदे के फूल",
      cinematic_luxury: "उदाहरण: काले कपड़ों में महिला, डायमंड और पन्ने का हार पहने, गहरे बैकग्राउंड पर नाटकीय रोशनी में",
      quiet_luxury: "उदाहरण: पतली गोल्ड अंगूठी और ब्रेसलेट पहना हाथ, धूप वाली खिड़की के पास लिनन पर रखा",
      signature_studio: "उदाहरण: गहरे रंग के पत्थर पर रखी गोल्ड सॉलिटेयर अंगूठी, बिना मॉडल",
    },
  },
});
