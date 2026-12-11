/**
 * Choices the seller makes in the studio before creating a photo: the output
 * size (aspect ratio) and, optionally, what kind of jewellery the photo shows.
 * No server-only imports — shared by the studio UI and the generation API.
 */

export const PHOTO_FORMAT_IDS = ["catalogue", "square", "story", "banner"] as const;
export type PhotoFormatId = (typeof PHOTO_FORMAT_IDS)[number];
export const DEFAULT_PHOTO_FORMAT: PhotoFormatId = "catalogue";

export type PhotoFormat = {
  id: PhotoFormatId;
  label: string;
  /** Where the size is used, in a few words. */
  useFor: string;
  /** Gemini imageConfig.aspectRatio. */
  aspectRatio: "4:5" | "1:1" | "9:16" | "16:9";
  /** Framing rule given to the planner and image model. */
  frame: string;
};

export const PHOTO_FORMATS: Record<PhotoFormatId, PhotoFormat> = {
  catalogue: {
    id: "catalogue",
    label: "Catalogue",
    useFor: "Website & marketplaces",
    aspectRatio: "4:5",
    frame: "Portrait 4:5 frame.",
  },
  square: {
    id: "square",
    label: "Instagram post",
    useFor: "Feed posts & WhatsApp",
    aspectRatio: "1:1",
    frame: "Square 1:1 frame, with the jewellery centred and balanced.",
  },
  story: {
    id: "story",
    label: "Story / Reel",
    useFor: "Instagram & WhatsApp status",
    aspectRatio: "9:16",
    frame: "Tall vertical 9:16 frame; keep the jewellery in the central area, clear of the top and bottom edges.",
  },
  banner: {
    id: "banner",
    label: "Banner",
    useFor: "Website & ads",
    aspectRatio: "16:9",
    frame: "Wide landscape 16:9 frame; place the jewellery slightly off-centre with calm, uncluttered space beside it.",
  },
};

export function isPhotoFormatId(value: unknown): value is PhotoFormatId {
  return typeof value === "string" && (PHOTO_FORMAT_IDS as readonly string[]).includes(value);
}

export const JEWELLERY_CATEGORY_IDS = [
  "necklace",
  "earrings",
  "ring",
  "bangles",
  "bracelet",
  "pendant",
  "set",
  "maang_tikka",
  "nose_ring",
  "anklet",
  "mangalsutra",
  "other",
] as const;
export type JewelleryCategoryId = (typeof JEWELLERY_CATEGORY_IDS)[number];

export type JewelleryCategory = {
  id: JewelleryCategoryId;
  label: string;
  sub: string;
  /** Hint passed to the AI analyser (it still describes only what it sees). */
  hint: string | null;
};

export const JEWELLERY_CATEGORIES: Record<JewelleryCategoryId, JewelleryCategory> = {
  necklace: { id: "necklace", label: "Necklace", sub: "Haar, choker, rani haar", hint: "a necklace (haar or choker)" },
  earrings: { id: "earrings", label: "Earrings", sub: "Jhumka, studs, chandbali", hint: "earrings (one earring or a pair)" },
  ring: { id: "ring", label: "Ring", sub: "Finger ring", hint: "a finger ring" },
  bangles: { id: "bangles", label: "Bangles", sub: "Bangles & kadas", hint: "bangles or a kada" },
  bracelet: { id: "bracelet", label: "Bracelet", sub: "Wrist jewellery", hint: "a bracelet" },
  pendant: { id: "pendant", label: "Pendant", sub: "Pendant & chain", hint: "a pendant, with or without its chain" },
  set: { id: "set", label: "Jewellery set", sub: "Necklace & earrings", hint: "a matching jewellery set (necklace with earrings)" },
  maang_tikka: { id: "maang_tikka", label: "Maang tikka", sub: "Forehead jewellery", hint: "a maang tikka" },
  nose_ring: { id: "nose_ring", label: "Nose ring", sub: "Nath & nose pin", hint: "a nose ring (nath) or nose pin" },
  anklet: { id: "anklet", label: "Payal", sub: "Anklet", hint: "a payal (anklet)" },
  mangalsutra: { id: "mangalsutra", label: "Mangalsutra", sub: "Black-bead chain", hint: "a mangalsutra" },
  other: { id: "other", label: "Something else", sub: "Let the AI decide", hint: null },
};

export function isJewelleryCategoryId(value: unknown): value is JewelleryCategoryId {
  return typeof value === "string" && (JEWELLERY_CATEGORY_IDS as readonly string[]).includes(value);
}
