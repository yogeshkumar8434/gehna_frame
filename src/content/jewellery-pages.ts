import type { StyleId } from "@/lib/agent/photography-styles";
import { showcasePairs, type ShowcasePair } from "./media";

/**
 * One SEO landing page per jewellery type: /ai-jewellery-photoshoot/<slug>.
 * Only claim what the product does today; examples are real GehnaFrame results.
 */
export type JewelleryPage = {
  slug: string;
  /** Short name used in lists and breadcrumbs. */
  name: string;
  /** <title> (brand is appended by the layout template). */
  title: string;
  description: string;
  h1: string;
  intro: string;
  example: ShowcasePair;
  /** Styles that flatter this type most, best first. */
  styles: StyleId[];
  tips: string[];
  faqs: { q: string; a: string }[];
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
  },
];

export function findJewelleryPage(slug: string): JewelleryPage | undefined {
  return JEWELLERY_PAGES.find((page) => page.slug === slug);
}
