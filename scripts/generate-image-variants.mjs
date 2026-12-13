/**
 * Responsive copies of every image in src/assets, made once at build time.
 *
 *   npm run images        (also runs automatically before `dev` and `build`)
 *
 * The site serves images as static files (no resizing on the 2 GB server, and
 * Cloudflare caches them at the edge). Without this step every visitor would
 * download each picture at full size, even into a 160 px tile on a phone.
 *
 * For each src/assets/**\/NAME.(webp|png|jpg) this writes
 *   public/_v/NAME-WIDTH.HASH.webp    for each WIDTH below the original's width
 * and src/lib/images/variants.json, which the next/image loader
 * (src/lib/images/loader.ts) uses to pick the right file for the srcset.
 * HASH is the source content (plus encoder settings), so the files can be
 * cached forever and a changed picture always gets a new URL.
 *
 * File names in src/assets must be unique (the loader matches by name).
 * Generated files are git-ignored; the manifest is committed so type checks
 * and lint work without running this first.
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, "src/assets");
const OUT = path.join(ROOT, "public/_v");
const MANIFEST = path.join(ROOT, "src/lib/images/variants.json");
/** Must match images.deviceSizes + images.imageSizes in next.config.ts. */
const WIDTHS = [160, 240, 320, 480, 640, 828, 1080, 1280, 1600, 1920];
const ENCODER = { quality: 74, effort: 5, smartSubsample: true };
const VERSION = `v1:${JSON.stringify(ENCODER)}`;
const PARALLEL = 4;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (/\.(webp|png|jpe?g)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

const exists = (file) =>
  stat(file).then(
    () => true,
    () => false,
  );

async function main() {
  const files = (await walk(ASSETS)).sort();
  const names = new Map();
  for (const file of files) {
    const name = path.basename(file).replace(/\.[^.]+$/, "");
    if (names.has(name)) throw new Error(`Duplicate image name "${name}": ${path.relative(ROOT, names.get(name))} and ${path.relative(ROOT, file)}. Rename one.`);
    names.set(name, file);
  }

  await mkdir(OUT, { recursive: true });
  const manifest = {};
  const wanted = new Set();
  let made = 0;
  const queue = [...names.entries()];

  async function work() {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const [name, file] = item;
      const data = await readFile(file);
      const hash = createHash("sha256").update(VERSION).update(data).digest("base64url").slice(0, 10);
      const { width } = await sharp(data).metadata();
      if (!width) continue;
      const widths = WIDTHS.filter((w) => w < width);
      manifest[name] = { h: hash, w: widths };
      for (const w of widths) {
        const target = path.join(OUT, `${name}-${w}.${hash}.webp`);
        wanted.add(path.basename(target));
        if (await exists(target)) continue;
        await writeFile(target, await sharp(data).resize({ width: w }).webp(ENCODER).toBuffer());
        made++;
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, work));

  // Remove copies of pictures that changed or were deleted.
  let removed = 0;
  for (const entry of await readdir(OUT)) {
    if (!wanted.has(entry)) {
      await rm(path.join(OUT, entry));
      removed++;
    }
  }

  const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
  const json = `${JSON.stringify(sorted, null, 1)}\n`;
  const previous = await readFile(MANIFEST, "utf8").catch(() => "");
  if (previous !== json) {
    await mkdir(path.dirname(MANIFEST), { recursive: true });
    await writeFile(MANIFEST, json);
  }
  console.log(`images: ${names.size} pictures, ${wanted.size} sizes (${made} new, ${removed} removed)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
