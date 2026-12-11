/**
 * GehnaFrame photography styles.
 *
 * The user picks a style; the agent still detects the jewellery and plans the
 * framing. Each style is GehnaFrame's own art-direction rule set (palette,
 * wardrobe, set, light, camera, mood) — written as original guidance, not
 * copied from any brand's campaign. The jewellery stays the hero in every style.
 *
 * Client-safe: no server imports, so the UI can render the picker from it.
 */

export const STYLE_IDS = [
  "modern_elegant",
  "royal_rajasthan",
  "bridal_heritage",
  "cinematic_luxury",
  "quiet_luxury",
  "signature_studio",
] as const;

export type StyleId = (typeof STYLE_IDS)[number];

export const DEFAULT_STYLE_ID: StyleId = "modern_elegant";

export interface PhotographyStyle {
  id: StyleId;
  name: string;
  /** Three short words for the UI. */
  tagline: string;
  /** One sentence for the UI. */
  description: string;
  /** False for product-only photography (no model). */
  withModel: boolean;
  /** Jewellery this style flatters most (guidance for the planner, not a restriction). */
  bestFor: string;
  artDirection: {
    palette: string;
    wardrobe: string;
    set: string;
    lighting: string;
    camera: string;
    mood: string;
    avoid: string;
  };
}

export const PHOTOGRAPHY_STYLES: Record<StyleId, PhotographyStyle> = {
  modern_elegant: {
    id: "modern_elegant",
    name: "Modern Elegant",
    tagline: "Minimal · Sophisticated · Contemporary",
    description: "Clean studio light, soft neutral tones and natural skin for contemporary pieces.",
    withModel: true,
    bestFor: "Delicate diamond pendants, minimalist rings, everyday gold and contemporary designs.",
    artDirection: {
      palette: "Ivory, warm white, soft greige and nude tones; the metal and stones supply the only strong colour.",
      wardrobe: "Minimal contemporary tailoring in ivory, cream or soft camel — clean necklines, fine knits or crisp shirting; no prints.",
      set: "Seamless warm-white or pale stone backdrop with a gentle tonal gradient; no props.",
      lighting: "Large diffused key light with soft fill and a subtle rim; even, flattering and clean, with crisp specular highlights on metal.",
      camera: "Subtle three-quarter angles, gentle hand or neck gestures, calm negative space.",
      mood: "Effortless, modern luxury; quiet confidence.",
      avoid: "Heavy makeup, busy textures, dramatic shadows, traditional costume.",
    },
  },
  royal_rajasthan: {
    id: "royal_rajasthan",
    name: "Royal Rajasthan",
    tagline: "Traditional · Heritage · Regal",
    description: "Antique gold, deep maroon textiles and warm directional light for heritage pieces.",
    withModel: true,
    bestFor: "Kundan, polki, meenakari, temple and heritage-inspired gold jewellery.",
    artDirection: {
      palette: "Deep maroon, antique gold, saffron and warm ochre accents, with rich but muted saturation.",
      wardrobe: "Hand-woven silks, brocade or bandhani with zari borders; an odhni or dupatta draped near — never over — the piece.",
      set: "Warm-toned plaster wall or carved-wood texture softly out of focus; at most a hint of jharokha arch shape. No palace props.",
      lighting: "Warm directional window-style key from one side with gentle falloff into shadow, a soft bounce to keep stone detail readable.",
      camera: "Graceful, regal posture; slight upward or side angle that gives the piece presence.",
      mood: "Regal, timeless Rajasthani heritage — grand but restrained.",
      avoid: "Costume-like overstyling, cluttered props, neon colour, competing statement jewellery.",
    },
  },
  bridal_heritage: {
    id: "bridal_heritage",
    name: "Bridal Heritage",
    tagline: "Wedding · Festive · Traditional",
    description: "Rich silk, deep bridal reds and graceful styling, cropped tight on the jewellery.",
    withModel: true,
    bestFor: "Bridal sets, chokers, rani haar, maang tikka, nath, kadas and festive gold.",
    artDirection: {
      palette: "Bridal red, deep crimson, rose gold and ivory highlights; warm, celebratory tones.",
      wardrobe: "Bridal silk or velvet lehenga or saree with fine zari or zardozi texture; a sheer dupatta edge may frame — never cover — the piece; mehendi on hands where hands are visible.",
      set: "Soft, warm out-of-focus background suggesting festive decor (blurred marigold or warm bokeh), never sharp or busy.",
      lighting: "Soft, glowing warm key with gentle fill and a delicate backlight that separates silhouette and veil edges.",
      camera: "Tighter crops than a typical bridal portrait so the product stays dominant; tender, graceful gestures.",
      mood: "Joyful, emotional, timeless Indian wedding elegance.",
      avoid: "Full bridal portraits, heavy veil over the jewellery, extra bridal jewellery that competes with the product.",
    },
  },
  cinematic_luxury: {
    id: "cinematic_luxury",
    name: "Cinematic High Jewellery",
    tagline: "Dramatic · Artistic · High luxury",
    description: "Deep jewel-toned darkness and sculpted highlights for statement pieces.",
    withModel: true,
    bestFor: "Statement diamonds, coloured gemstones, cocktail rings and high-jewellery necklaces.",
    artDirection: {
      palette: "Deep midnight blue, emerald, burgundy or charcoal — choose the one that best complements the stones; rich blacks.",
      wardrobe: "Dark velvet, satin or sculptural silk in a tone close to the background, so skin and jewellery glow against it.",
      set: "Deep, almost seamless dark backdrop with a subtle tonal gradient; no props.",
      lighting: "Low-key chiaroscuro: a hard, sculpted key or strip light shaping the piece, controlled specular highlights, deep but detailed shadows; gemstones stay luminous and true in colour.",
      camera: "Bold, sculptural crops and angles with strong negative space.",
      mood: "Dramatic, artistic, high-luxury editorial.",
      avoid: "Crushed shadows that hide stone detail, flat light, artificial starbursts or glitter.",
    },
  },
  quiet_luxury: {
    id: "quiet_luxury",
    name: "Quiet Luxury Lifestyle",
    tagline: "Natural · Warm · Intimate",
    description: "Natural window light and organic textures for believable, refined everyday wear.",
    withModel: true,
    bestFor: "Everyday gold, fine chains, studs, stackable rings and lightweight bangles.",
    artDirection: {
      palette: "Warm neutrals: oat, sand, soft terracotta, linen white; natural skin tones.",
      wardrobe: "Relaxed premium fabrics — linen, cotton, cashmere-like knit — in muted tones; effortless, not styled-looking.",
      set: "Softly blurred lived-in setting (sunlit linen, warm wood, a window edge), always secondary to the piece.",
      lighting: "Soft natural window light with gentle directional warmth; no studio look.",
      camera: "Intimate, candid-feeling close-ups — a hand at the collarbone, fingers on fabric — the model gives context, not focus.",
      mood: "Natural, warm, intimate and refined.",
      avoid: "Posed glamour, heavy makeup, dramatic studio lighting.",
    },
  },
  signature_studio: {
    id: "signature_studio",
    name: "Signature Product Studio",
    tagline: "Macro · Catalogue · Craftsmanship",
    description: "No model: sharp macro product photography that shows settings and craftsmanship.",
    withModel: false,
    bestFor: "Any piece. Especially good for showing stone settings, chain structure and fine craftsmanship.",
    artDirection: {
      palette: "Pure white, warm cream or a precisely lit deep charcoal surface — whichever best reveals this metal and these stones.",
      wardrobe: "None — no model, mannequin, hands or body parts.",
      set: "The piece alone on a seamless surface or a subtle stone/acrylic plinth, with a soft natural contact shadow or gentle reflection; necklaces laid in a clean, symmetrical curve, earrings as a matched pair, rings standing or at a slight tilt.",
      lighting: "Controlled product lighting: large diffusers for clean metal gradients, small precise highlights for stone brilliance, no blown highlights or colour casts.",
      camera: "Macro or close product framing, slight elevated three-quarter angle or flat lay, entire piece in frame with comfortable margins, focus stacked so the whole piece is sharp.",
      mood: "Precise, premium catalogue craftsmanship.",
      avoid: "Any person, hands or body parts; props that touch or overlap the piece; artificial sparkle.",
    },
  },
};

export function isStyleId(value: unknown): value is StyleId {
  return typeof value === "string" && (STYLE_IDS as readonly string[]).includes(value);
}

export function getStyle(id: StyleId = DEFAULT_STYLE_ID): PhotographyStyle {
  return PHOTOGRAPHY_STYLES[id];
}

/** Style brief as plain text for the planner, image model and verifier. */
export function styleBrief(style: PhotographyStyle): string {
  const a = style.artDirection;
  return [
    `Style: ${style.name} (${style.tagline}) — ${style.withModel ? "model-wearing close-up" : "product-only, NO model"}.`,
    `Palette: ${a.palette}`,
    `Wardrobe: ${a.wardrobe}`,
    `Set: ${a.set}`,
    `Lighting: ${a.lighting}`,
    `Camera: ${a.camera}`,
    `Mood: ${a.mood}`,
    `Avoid: ${a.avoid}`,
  ].join("\n");
}
