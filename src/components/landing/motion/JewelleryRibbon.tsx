import Image from "next/image";
import { CATEGORY_STYLE_PREVIEWS } from "@/content/category-style-previews";
import type { Locale } from "@/i18n/config";
import { commonText } from "@/i18n/messages/common";
import { ribbonText } from "@/i18n/messages/motion";
import type { JewelleryCategoryId } from "@/lib/agent/photo-options";
import type { StyleId } from "@/lib/agent/photography-styles";
import { Container } from "../primitives";

/** One sample per jewellery type, each in a different look, so the strip shows range. */
const ITEMS: { category: Exclude<JewelleryCategoryId, "other">; style: StyleId }[] = [
  { category: "nose_ring", style: "royal_rajasthan" },
  { category: "necklace", style: "bridal_heritage" },
  { category: "ring", style: "signature_studio" },
  { category: "earrings", style: "modern_elegant" },
  { category: "maang_tikka", style: "bridal_heritage" },
  { category: "bangles", style: "royal_rajasthan" },
  { category: "pendant", style: "cinematic_luxury" },
  { category: "anklet", style: "bridal_heritage" },
  { category: "mangalsutra", style: "modern_elegant" },
  { category: "bracelet", style: "quiet_luxury" },
  { category: "set", style: "royal_rajasthan" },
];

function Tile({ category, style, locale, hidden }: (typeof ITEMS)[number] & { locale: Locale; hidden?: boolean }) {
  const c = commonText[locale];
  const piece = c.categories[category].label;
  const styleName = c.styles[style].name;
  return (
    <li className="relative w-36 shrink-0 overflow-hidden rounded-xs bg-obsidian-soft sm:w-44" aria-hidden={hidden || undefined}>
      <Image
        src={CATEGORY_STYLE_PREVIEWS[category][style]}
        alt={hidden ? "" : ribbonText[locale].sampleAlt(piece, styleName)}
        sizes="(min-width: 640px) 176px, 144px"
        loading="lazy"
        className="aspect-[4/5] h-auto w-full object-cover"
      />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian/85 to-transparent px-3 pt-8 pb-2.5 text-ivory">
        <span className="block text-sm font-medium">{piece}</span>
        <span className="block text-[0.7rem] text-ivory/70">{styleName}</span>
      </span>
    </li>
  );
}

/**
 * Slow, endless strip of sample photos, one per jewellery type. CSS-only
 * animation (pauses on hover/focus; becomes a swipeable row for reduced
 * motion). Images are small and lazy-loaded below the fold.
 */
export function JewelleryRibbon({ locale }: { locale: Locale }) {
  const t = ribbonText[locale];
  return (
    <section aria-labelledby="ribbon-title" className="ribbon-section on-dark overflow-hidden bg-obsidian py-16 text-ivory sm:py-20">
      <Container className="mb-9 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="ribbon-title" className="font-display text-3xl sm:text-4xl">
            <span className="gold-shimmer">{t.title}</span>
          </h2>
          <p className="mt-3 max-w-xl text-taupe">{t.body}</p>
        </div>
        <p className="text-xs text-taupe/70">{t.note}</p>
      </Container>
      <div className="ribbon">
        <ul className="ribbon-track flex gap-4 pr-4">
          {ITEMS.map((item) => (
            <Tile key={item.category} {...item} locale={locale} />
          ))}
          {ITEMS.map((item) => (
            <Tile key={`${item.category}-2`} {...item} locale={locale} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}
