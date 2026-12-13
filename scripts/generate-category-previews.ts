/**
 * Generate the style samples shown in /create for EACH jewellery type, so a
 * customer who picks "Nose ring" sees a nose ring in every style (not a
 * generic earring photo).
 *
 *   npm run previews:categories                         # every type × every style (skips existing files)
 *   npm run previews:categories -- nose_ring            # one type, all styles
 *   npm run previews:categories -- nose_ring:royal_rajasthan --force
 *
 * Text prompts only (no reference or third-party photos). Saved as 640×800
 * WebP in src/assets/style-previews/{type}/{type}__{style}.webp (unique file names: the image loader matches files by name). Review every image
 * before committing it.
 */
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { loadAgentConfig } from "../src/lib/agent/config";
import { sanitiseErrorMessage } from "../src/lib/agent/errors";
import { JEWELLERY_CATEGORY_IDS, type JewelleryCategoryId } from "../src/lib/agent/photo-options";
import { PHOTOGRAPHY_STYLES, STYLE_IDS, styleBrief, type StyleId } from "../src/lib/agent/photography-styles";

const OUT_DIR = path.resolve("src/assets/style-previews");
const PARALLEL = 3;

type Category = Exclude<JewelleryCategoryId, "other">;

/** The piece, styled to suit each look; and how it is worn (close crop so it stays the hero). */
const PIECE: Record<Category, { piece: (style: StyleId) => string; worn: string }> = {
  necklace: {
    piece: (s) =>
      s === "royal_rajasthan" || s === "bridal_heritage"
        ? "an ornate gold kundan choker necklace with pearl drops"
        : s === "cinematic_luxury"
          ? "a diamond and emerald necklace"
          : "a fine gold necklace with small diamonds",
    worn: "worn on the neck and collarbone; tight crop from chin to upper chest",
  },
  earrings: {
    piece: (s) => (s === "royal_rajasthan" || s === "bridal_heritage" ? "a pair of gold temple jhumka earrings with ruby and pearl" : "a pair of gold drop earrings with a diamond"),
    worn: "worn on the ear; three-quarter profile close-up of the ear, jawline and neck",
  },
  ring: {
    piece: (s) => (s === "royal_rajasthan" || s === "bridal_heritage" ? "a gold kundan cocktail ring" : "a gold solitaire diamond ring"),
    worn: "worn on the ring finger; close-up of a graceful hand",
  },
  bangles: {
    piece: (s) => (s === "royal_rajasthan" || s === "bridal_heritage" ? "a stack of carved gold bangles and a kada" : "two slim gold bangles"),
    worn: "worn on the wrist; close-up of the forearm and wrist",
  },
  bracelet: {
    piece: () => "a fine gold and diamond tennis bracelet",
    worn: "worn on the wrist; close-up of the wrist and hand",
  },
  pendant: {
    piece: (s) => (s === "royal_rajasthan" || s === "bridal_heritage" ? "a gold kundan pendant on a fine chain" : "a gold pendant with a pear-shaped emerald on a fine chain"),
    worn: "worn on a fine chain at the neckline; tight crop of the neck and collarbone",
  },
  set: {
    piece: () => "a matching gold necklace and earrings set",
    worn: "worn together; close portrait from the ears to the upper chest so both pieces are visible",
  },
  maang_tikka: {
    piece: (s) => (s === "royal_rajasthan" || s === "bridal_heritage" ? "an ornate gold kundan maang tikka with pearl drops" : "a delicate gold and diamond maang tikka"),
    worn: "worn at the centre parting of the hair, resting on the forehead; close-up of the forehead and hairline",
  },
  nose_ring: {
    piece: (s) =>
      s === "royal_rajasthan" || s === "bridal_heritage"
        ? "a traditional gold nath (nose ring) with pearls and a fine chain to the ear"
        : "a delicate gold nose ring (nath) with a small diamond",
    worn: "worn on the left nostril; close side-profile of the nose, cheek and lips so the nose ring is large, sharp and clearly the subject",
  },
  anklet: {
    piece: (s) => (s === "royal_rajasthan" || s === "bridal_heritage" ? "a silver payal (anklet) with small ghungroo bells" : "a fine gold chain anklet"),
    worn: "worn on the ankle; close-up of the ankle and foot",
  },
  mangalsutra: {
    piece: () => "a mangalsutra: a black and gold bead chain with a gold pendant",
    worn: "worn at the neck; tight crop of the neck and collarbone",
  },
};

function promptFor(category: Category, style: StyleId) {
  const { piece, worn } = PIECE[category];
  const s = PHOTOGRAPHY_STYLES[style];
  const subject = s.withModel
    ? `Photograph ${piece(style)}, ${worn}, on an adult Indian woman. The jewellery is the hero: large in frame, in sharp focus and clearly recognisable.`
    : `Product photograph of ${piece(style)} on its own. No person, no hands, no body parts. The jewellery fills much of the frame, in sharp focus.`;
  return [
    "Create an original, photorealistic luxury jewellery photograph to use as a small style thumbnail.",
    subject,
    "",
    styleBrief(s),
    "",
    "Vertical 4:5 composition. No text, logos, watermarks or borders. Do not imitate any real brand, campaign or person.",
  ].join("\n");
}

async function exists(file: string) {
  return stat(file).then(
    () => true,
    () => false,
  );
}

async function main() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set (add it to .env.local).");
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const filters = args.filter((a) => !a.startsWith("--"));

  const jobs: { category: Category; style: StyleId }[] = [];
  for (const category of JEWELLERY_CATEGORY_IDS.filter((c): c is Category => c !== "other")) {
    for (const style of STYLE_IDS) {
      const wanted = !filters.length || filters.some((f) => f === category || f === `${category}:${style}`);
      if (wanted) jobs.push({ category, style });
    }
  }

  const config = loadAgentConfig();
  const models = [config.imageModel, ...config.imageFallbackModels];
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  let made = 0;
  let failed = 0;

  async function run({ category, style }: (typeof jobs)[number]) {
    const file = path.join(OUT_DIR, category, `${category}__${style}.webp`);
    if (!force && (await exists(file))) return;
    await mkdir(path.dirname(file), { recursive: true });
    for (const model of models) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: [{ role: "user", parts: [{ text: promptFor(category, style) }] }],
          config: {
            responseModalities: ["TEXT", "IMAGE"],
            candidateCount: 1,
            imageConfig: { aspectRatio: "4:5", imageSize: "1K" },
            httpOptions: { timeout: 120_000, retryOptions: { attempts: 2 } },
          },
        });
        const part = response.candidates?.[0]?.content?.parts?.filter((p) => p.inlineData?.data && !p.thought).at(-1);
        if (!part?.inlineData?.data) throw new Error("No image returned.");
        const webp = await sharp(Buffer.from(part.inlineData.data, "base64")).resize(640, 800, { fit: "cover" }).webp({ quality: 76 }).toBuffer();
        await writeFile(file, webp);
        made++;
        console.log(`✓ ${category}/${style} (${model}) ${(webp.length / 1024).toFixed(0)} KB`);
        return;
      } catch (error) {
        console.warn(`✗ ${category}/${style} with ${model}: ${sanitiseErrorMessage(error)}`);
      }
    }
    failed++;
  }

  const queue = [...jobs];
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await run(job);
  }));
  console.log(`done: ${made} made, ${failed} failed, ${jobs.length - made - failed} already existed`);
  if (failed) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(sanitiseErrorMessage(error));
    process.exitCode = 1;
  })
  .then(() => process.exit());
