import Image from "next/image";
import { showcasePairs } from "@/content/media";
import type { ShowcasePairId } from "@/content/blog/types";
import { RichText } from "./RichText";

/** A real before/after pair from the showcase: the uploaded phone photo and the GehnaFrame result. */
export function BeforeAfterFigure({ pair, caption, priority = false }: { pair: ShowcasePairId; caption: string; priority?: boolean }) {
  const { before, after } = showcasePairs[pair];
  return (
    <figure className="my-10">
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {[
          { image: before, label: "Phone photo" },
          { image: after, label: "GehnaFrame photo" },
        ].map(({ image, label }) => (
          <div key={label} className="relative">
            <Image
              src={image.src}
              alt={image.alt}
              sizes="(min-width: 1024px) 22rem, 46vw"
              className="aspect-[4/5] w-full rounded-xs object-cover"
              priority={priority}
            />
            <span className="absolute top-3 left-3 bg-obsidian/80 px-2 py-1 text-[0.625rem] font-semibold tracking-[0.18em] text-ivory uppercase">
              {label}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">
        <RichText text={caption} />
      </figcaption>
    </figure>
  );
}
