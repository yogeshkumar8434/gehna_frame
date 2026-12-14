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
  /**
   * Model framing for this style, replacing the default tight body-area crop.
   * Use it when the style cannot be recognised from a tight crop (a bride is
   * recognised by her dupatta, sindoor and mehendi, not by her collarbone).
   */
  framing?: string;
  /** Cues that must be clearly visible for the photo to read as this style (checked by the quality reviewer). */
  signature?: string[];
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
    // Bridal is recognised from the bride, not the crop: dupatta over the head,
    // sindoor and bindi, bridal makeup, mehendi, red zari silk and festive light.
    // These cues are non-jewellery, so they never compete with the product.
    framing:
      "Bridal portrait-detail: a little wider than a catalogue close-up so the photo unmistakably reads as an Indian bride, while the product stays the largest, sharpest subject (about a third of the frame or more). Necklace, choker, rani haar, set, pendant or mangalsutra: from the lips (the eyes are always out of frame) down to just below the piece (a choker sits in the upper half of the frame and spans at least half its width), the bridal dupatta draped over the head, covering the ears, and falling on both shoulders to frame the neckline; no hands in frame. Earrings: a close three-quarter profile from the hairline to the chin, the ear and earring near the centre and the earring filling at least a quarter of the frame height, hair tucked behind the ear, the dupatta over the head and pinned back behind the ear. Maang tikka or nose ring (nath): a close three-quarter face from the hairline to the chin with eyes softly lowered, the dupatta over the head framing, never covering, the piece. Ring, bangles, kada or bracelet: only the hands, wrists and forearms (no face, neck or chest in frame), hands with intricate bridal mehendi resting gracefully on the embroidered lehenga and the dupatta edge, the piece large in frame and turned to show its design; worn exactly as the reference shows (a pair of kadas stays two kadas on one wrist, not a stack of extra bangles). Anklet (payal): mehendi or alta-painted feet with the embroidered lehenga hem.",
    signature: [
      "The product is the ONLY jewellery in the photo: no other necklace, choker, earrings, maang tikka, nath, bangles or rings, even though she is a bride; the bridal look comes only from clothing, grooming, mehendi and setting",
      "A deep red or crimson bridal lehenga or saree with dense gold zari or zardozi embroidery",
      "A sheer red bridal dupatta with a gold embroidered border draped over the head or shoulders, framing (never covering) the piece",
      "Bridal grooming only for face pieces (earrings, maang tikka, nath), where the eyes and hairline are in frame: soft bridal makeup, a small red bindi, sindoor in the hair parting. For necklaces, chokers, pendants and sets the crop stays below the nose, so leave out bindi and sindoor and let the dupatta, embroidery and light say bridal",
      "Intricate dark-brown bridal mehendi on any visible hands, or alta on visible feet",
      "Warm festive light far behind: softly blurred diyas, fairy lights or marigold garlands",
      "A shy, joyful bridal gesture: lowered gaze, gentle smile, or fingertips lightly touching the dupatta",
    ],
    artDirection: {
      palette: "Bridal red, deep crimson and maroon with rich gold, rose-gold and ivory highlights; warm, celebratory, wedding-day tones.",
      wardrobe: "A heavy bridal lehenga or Banarasi saree in red or crimson with dense gold zari or zardozi embroidery, and a sheer red dupatta with a gold border over the head or shoulders. The outfit must look like a wedding outfit, never a casual or office top.",
      set: "Soft, warm, out-of-focus wedding decor far behind: glowing diya or fairy-light bokeh, hints of marigold and rose garlands. Never sharp or busy.",
      lighting: "Soft, glowing warm key from the front-side with gentle fill, plus a delicate backlight that rims the dupatta edge and lifts the stones. Keep white balance accurate so the gold stays true gold and is not tinted pink by the red fabric.",
      camera: "85-100mm portrait-detail perspective, shallow depth of field; focus on the jewellery, the face (when visible) softly sharp. Tender, graceful bridal gestures.",
      mood: "Joyful, emotional, timeless Indian wedding day: the bride a moment before the pheras.",
      avoid: "A casual, modern or plain outfit; a western white bridal look; a full-body or wide bridal portrait; the veil or hair covering any part of the piece; additional necklaces, earrings, tikka or bangles that compete with the product (bridal cues must be non-jewellery: dupatta, sindoor, bindi, mehendi, embroidery).",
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
      palette: "Chosen to make this metal and these stones glow: clean white or soft dove-grey for diamonds, silver and polki; warm ivory, champagne or blush tones for yellow gold, kundan and pearls; deep charcoal only for bright gold or high-shine pieces, and then lit with a strong defined key.",
      wardrobe: "None — no model, mannequin, hands or body parts.",
      set: "The piece alone on a premium surface: seamless white or grey sweep, raw silk or linen with a fine weave, softly draped champagne satin, or a matte stone or acrylic plinth, with a crisp natural contact shadow or gentle reflection. At most one quiet prop far from the piece (a few dried flowers or petals, out of focus). Necklaces laid in a clean symmetrical curve, earrings standing as a matched pair, rings upright or at a slight tilt.",
      lighting: "Bright, well-exposed, directional studio light like a window-lit set: a defined soft key from one side giving shape and a crisp contact shadow, large diffusers for clean metal gradients, small precise highlights for stone brilliance. The jewellery is the brightest, most luminous thing in the frame; never dim, grey or flat, no blown highlights or colour casts.",
      camera: "Macro or close product framing, slight elevated three-quarter angle or flat lay, entire piece in frame with comfortable margins, focus stacked so the whole piece is sharp.",
      mood: "Precise, luminous, premium catalogue craftsmanship: the kind of photo that sells on a brand website.",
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
/** `forSet`: a multi-piece set, whose own framing (see setFraming) replaces the style's single-piece framing. */
export function styleBrief(style: PhotographyStyle, forSet = false): string {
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
    style.withModel && style.framing
      ? forSet
        ? "Framing: set framing (every piece visible) replaces this style's single-piece crop; keep the style's wardrobe, set, light and mood."
        : `Framing: ${style.framing}`
      : null,
    style.signature?.length ? `Must clearly show (style signature): ${style.signature.join("; ")}.` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/* ------------------------------------------------------------ Jewellery sets */

/** The separate pieces of a multi-piece set (e.g. necklace + earrings + ring), or [] for a single product. */
export function setPiecesOf(analysis: { setPieces?: string[] }): string[] {
  const pieces = (analysis.setPieces ?? []).map((piece) => piece.trim()).filter(Boolean);
  return pieces.length > 1 ? pieces : [];
}

/**
 * Framing for a multi-piece set. Replaces the style's single-piece crop: every
 * piece must be worn and visible in the one photo, so the crop is as wide as
 * the pieces need and no wider.
 */
export function setFraming(pieces: string[], withModel: boolean): string {
  const list = pieces.join("; ");
  if (!withModel) {
    return `This is a ${pieces.length}-piece set (${list}). Arrange ALL pieces together in one balanced composition (e.g. the necklace in a graceful curve, earrings as a pair beside it, the ring in front), each fully visible and sharp, none overlapping another's design.`;
  }
  return `This is a ${pieces.length}-piece set (${list}). ALL pieces must be worn by the same model and clearly visible in this one photo: frame wide enough to include every piece and no wider (necklace with earrings: a three-quarter portrait from the hairline to the upper chest, hair tucked and any dupatta pulled back so both visible ears show the earrings; a ring, bangle or bracelet in the set: one hand raised gracefully near the collarbone or cheek so it shows; a maang tikka in the set: the hairline parting in frame). Show each piece's detail by bringing the camera closer, never by enlarging the jewellery: every piece keeps its true, life-size scale on the model.`;
}
