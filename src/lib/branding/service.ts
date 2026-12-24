import "server-only";
import { logger } from "@/lib/logger";
import { getLogoSettings } from "@/lib/profile/service";
import { imageStore } from "@/lib/storage/s3";
import type { ImageStore } from "@/lib/storage/types";
import { applyLogo } from "./apply-logo";
import { isOwnedLogoKey } from "./logo-keys";

/**
 * Server glue for branding generated photos with the shop's logo.
 *
 * Logo objects never change once written (a new upload gets a new key), so the
 * bytes are cached in memory by key for a while: one S3 read per logo instead
 * of one per photo.
 */
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map<string, { data: Buffer; at: number }>();

async function logoBytes(store: ImageStore, key: string): Promise<Buffer | null> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
  if (!store.get) return null;
  const data = await store.get(key);
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { data, at: Date.now() });
  return data;
}

// At most two composites at once: the server has 2 GB of memory (same budget as previews).
let running = 0;
const waiting: (() => void)[] = [];
async function limited<T>(task: () => Promise<T>): Promise<T> {
  if (running >= 2) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await task();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

/**
 * The photo with the user's logo bottom-right, or the photo unchanged when the
 * user has no logo or anything goes wrong. Never throws.
 */
export async function brandWithUserLogo(
  userId: string,
  image: Buffer,
  store: ImageStore = imageStore,
  position: "bottom-right" | "bottom-left" = "bottom-right",
): Promise<{ data: Buffer; branded: boolean }> {
  try {
    const { key, size } = await getLogoSettings(userId);
    if (!key || !isOwnedLogoKey(key, userId)) return { data: image, branded: false };
    const logo = await logoBytes(store, key);
    if (!logo) return { data: image, branded: false };
    const data = await limited(() => applyLogo(image, logo, { size, position, onWarning: (message) => logger.warn("branding", message) }));
    return { data, branded: data !== image };
  } catch (error) {
    logger.warn("branding", `logo not applied: ${error instanceof Error ? error.message : String(error)}`);
    return { data: image, branded: false };
  }
}

/** Forget a cached logo (after replace/remove). */
export function forgetLogo(key: string | null | undefined): void {
  if (key) cache.delete(key);
}
