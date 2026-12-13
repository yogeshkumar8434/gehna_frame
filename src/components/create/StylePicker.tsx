"use client";

import Image from "next/image";
import { Check } from "lucide-react";
import { DEFAULT_STYLE_ID, PHOTOGRAPHY_STYLES, STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { useLocale } from "@/i18n/LocaleProvider";
import { commonText } from "@/i18n/messages/common";
import { createText } from "@/i18n/messages/create";
import { stylePreviewFor } from "@/content/style-previews";
import type { JewelleryCategoryId } from "@/lib/agent/photo-options";

type Props = {
  value: StyleId;
  /** Jewellery type chosen in step 1: the samples show that piece. */
  category: JewelleryCategoryId | null;
  onChange: (id: StyleId) => void;
  disabled?: boolean;
};

/** Visual style chooser: a native radio group rendered as picture cards. */
export function StylePicker({ value, category, onChange, disabled }: Props) {
  const locale = useLocale();
  const t = createText[locale].stylePicker;
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{t.legend}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {STYLE_IDS.map((id) => {
          const style = PHOTOGRAPHY_STYLES[id];
          const text = commonText[locale].styles[id];
          const preview = stylePreviewFor(category, id, locale);
          const selected = value === id;
          return (
            <label
              key={id}
              title={text.description}
              className={`group relative block cursor-pointer overflow-hidden rounded-xs bg-cream transition-[box-shadow,opacity] duration-300 ease-(--ease-luxe) has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-champagne-deep has-[input:disabled]:cursor-not-allowed ${
                selected
                  ? "shadow-[0_0_0_2px_var(--color-obsidian)]"
                  : "shadow-[0_0_0_1px_rgb(23_22_19/0.1)] hover:shadow-[0_0_0_1px_rgb(23_22_19/0.35)]"
              } ${disabled && !selected ? "opacity-50" : ""}`}
            >
              <input
                type="radio"
                name="style"
                value={id}
                checked={selected}
                onChange={() => onChange(id)}
                className="sr-only"
                aria-describedby={`style-${id}-hint`}
              />
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image
                  src={preview.image}
                  alt={preview.alt}
                  placeholder="blur"
                  sizes="(min-width: 1024px) 150px, (min-width: 640px) 30vw, 45vw"
                  className="h-full w-full object-cover transition-transform duration-700 ease-(--ease-luxe) group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-obsidian/85 via-obsidian/35 to-transparent"
                />
                {selected ? (
                  <span
                    aria-hidden
                    className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-ivory text-obsidian shadow-sm"
                  >
                    <Check className="size-3.5" strokeWidth={2.5} />
                  </span>
                ) : null}
                {id === DEFAULT_STYLE_ID ? (
                  <span className="eyebrow absolute left-2 top-2 rounded-xs bg-ivory/90 px-1.5 py-0.5 text-[0.6rem] text-obsidian">
                    {t.popular}
                  </span>
                ) : !style.withModel ? (
                  <span className="eyebrow absolute left-2 top-2 rounded-xs bg-ivory/90 px-1.5 py-0.5 text-[0.6rem] text-obsidian">
                    {t.noModel}
                  </span>
                ) : null}
                <span className="absolute inset-x-0 bottom-0 p-2.5 text-ivory sm:p-3">
                  <span className="block font-display text-lg leading-tight sm:text-xl lg:text-base">{text.name}</span>
                  <span id={`style-${id}-hint`} className="mt-0.5 block text-xs text-ivory/80">
                    {preview.hint}
                  </span>
                </span>
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
