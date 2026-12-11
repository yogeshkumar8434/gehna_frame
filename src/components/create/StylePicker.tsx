"use client";

import Image from "next/image";
import { Check } from "lucide-react";
import { DEFAULT_STYLE_ID, PHOTOGRAPHY_STYLES, STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { STYLE_PREVIEWS } from "@/content/style-previews";

type Props = {
  value: StyleId;
  onChange: (id: StyleId) => void;
  disabled?: boolean;
};

/** Visual style chooser: a native radio group rendered as picture cards. */
export function StylePicker({ value, onChange, disabled }: Props) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">Photography style</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {STYLE_IDS.map((id) => {
          const style = PHOTOGRAPHY_STYLES[id];
          const preview = STYLE_PREVIEWS[id];
          const selected = value === id;
          return (
            <label
              key={id}
              title={style.description}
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
                    Popular
                  </span>
                ) : !style.withModel ? (
                  <span className="eyebrow absolute left-2 top-2 rounded-xs bg-ivory/90 px-1.5 py-0.5 text-[0.6rem] text-obsidian">
                    No model
                  </span>
                ) : null}
                <span className="absolute inset-x-0 bottom-0 p-2.5 text-ivory sm:p-3">
                  <span className="block font-display text-lg leading-tight sm:text-xl lg:text-base">{style.name}</span>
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
