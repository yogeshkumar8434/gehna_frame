import Image, { type StaticImageData } from "next/image";
import type { JewelleryCategoryId } from "@/lib/agent/photo-options";
import anklet from "@/assets/categories/anklet.webp";
import bracelet from "@/assets/categories/bracelet.webp";
import maangTikka from "@/assets/categories/maang_tikka.webp";
import mangalsutra from "@/assets/categories/mangalsutra.webp";
import noseRing from "@/assets/categories/nose_ring.webp";
import other from "@/assets/categories/other.webp";
import necklace from "@/assets/showcase/choker-after.webp";
import earrings from "@/assets/showcase/jhumka-after.webp";
import bangles from "@/assets/showcase/kada-after.webp";
import pendant from "@/assets/showcase/pendant-after.webp";
import ring from "@/assets/showcase/ring-after.webp";
import set from "@/assets/styles/bridal_heritage.webp";

/** A real example photo for each jewellery type (generated with GehnaFrame's own pipeline). */
const IMAGES: Record<JewelleryCategoryId, { src: StaticImageData; position?: string }> = {
  necklace: { src: necklace, position: "50% 60%" },
  earrings: { src: earrings },
  ring: { src: ring },
  bangles: { src: bangles, position: "60% 50%" },
  bracelet: { src: bracelet },
  pendant: { src: pendant },
  set: { src: set, position: "50% 35%" },
  maang_tikka: { src: maangTikka, position: "50% 30%" },
  nose_ring: { src: noseRing },
  anklet: { src: anklet },
  mangalsutra: { src: mangalsutra },
  other: { src: other },
};

export function CategoryImage({ id, sizes, className = "" }: { id: JewelleryCategoryId; sizes: string; className?: string }) {
  const { src, position } = IMAGES[id];
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      placeholder="blur"
      style={{ objectPosition: position ?? "50% 50%" }}
      className={`object-cover transition-transform duration-700 ease-[var(--ease-luxe)] group-hover:scale-105 ${className}`}
    />
  );
}
