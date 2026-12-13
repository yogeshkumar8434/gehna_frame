"use client";

import type { ImageLoaderProps } from "next/image";
import variants from "./variants.json";

type Entry = { h: string; w: number[] };
const VARIANTS = variants as Record<string, Entry>;

/** /_next/static/media/NAME.BUILDHASH.webp (how Next serves `import x from "@/assets/..."`). */
const STATIC_MEDIA = /\/_next\/static\/media\/([^/]+?)\.[A-Za-z0-9_-]{6,}\.(?:webp|png|jpe?g)$/;

/**
 * next/image loader: picks the pre-made copy of a src/assets picture that is
 * at least `width` wide (see scripts/generate-image-variants.mjs). At or above
 * the original's width, and for anything that isn't a src/assets picture, the
 * original URL is used unchanged. No resizing happens on the server.
 */
export default function imageLoader({ src, width }: ImageLoaderProps): string {
  const name = STATIC_MEDIA.exec(src)?.[1];
  const entry = name ? VARIANTS[name] : undefined;
  if (!entry) return src;
  const fit = entry.w.find((w) => w >= width);
  return fit ? `/_v/${name}-${fit}.${entry.h}.webp` : src;
}
