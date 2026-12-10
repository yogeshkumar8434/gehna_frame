/**
 * Create the ordinary "before" phone photos used for the landing-page
 * before/after demos.
 *
 *   npm run showcase:befores                 # all pieces
 *   npm run showcase:befores -- ring kada    # some pieces
 *
 * Text prompts only (no reference or third-party photos). Each "before" is then
 * run through the real GehnaFrame pipeline to make its "after":
 *
 *   npm run test:agent -- src/assets/showcase/ring-before.webp --style signature_studio --out ./output/showcase
 *
 * so every pair on the site is genuine: the after was generated from the before.
 * Review every image before committing it.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { loadAgentConfig } from "../src/lib/agent/config";
import { sanitiseErrorMessage } from "../src/lib/agent/errors";

const OUT_DIR = path.resolve("src/assets/showcase");

const PHONE_LOOK =
  "Amateur smartphone snapshot, shot handheld by a jewellery shop owner, slightly tilted, mixed cool fluorescent and daylight, " +
  "flat unflattering light, mild noise, ordinary cluttered real-world background, nothing styled. " +
  "The jewellery is in sharp focus, fully visible and not cropped. Realistic, unedited, 4:5 portrait. No text, no watermark.";

const PIECES: Record<string, string> = {
  ring:
    "A thumb and index finger hold up a yellow-gold solitaire engagement ring with one round brilliant diamond in a four-claw cathedral setting, " +
    "above a battered wooden jeweller's workbench with pliers, tweezers, a loupe and scraps of polishing cloth.",
  kada:
    "A pair of broad yellow-gold Indian kada bangles with engraved floral patterns and small red stones, lying on a scratched glass shop counter " +
    "next to a calculator, a receipt book and a velvet tray, reflections of tube lights on the glass.",
  jhumka:
    "An open palm in a busy jewellery shop holding a pair of antique-gold temple jhumka earrings with small green and red stones and tiny pearl drops; " +
    "shop shelves and display boxes blurred behind.",
  choker:
    "A gold kundan choker necklace with white polki stones and small emerald-green drops, laid flat on a faded maroon velvet display board " +
    "on a shop counter, a plastic price tag attached, shadows from overhead lights.",
  pendant:
    "Fingers hold up a fine yellow-gold chain with a small teardrop pendant set with an emerald and a halo of tiny diamonds, " +
    "dangling in front of a cluttered home kitchen counter with a steel tumbler and a phone.",
  studs:
    "A pair of white-gold diamond cluster stud earrings sitting in an open plastic ziplock pouch on a plain office desk next to a phone charger and a pen.",
};

async function main() {
  const config = loadAgentConfig();
  const ai = new GoogleGenAI({ apiKey: config.apiKey }).models;
  const requested = process.argv.slice(2);
  const ids = requested.length ? requested : Object.keys(PIECES);
  await mkdir(OUT_DIR, { recursive: true });

  for (const id of ids) {
    const subject = PIECES[id];
    if (!subject) {
      console.error(`Unknown piece "${id}". Choose from: ${Object.keys(PIECES).join(", ")}`);
      process.exitCode = 2;
      continue;
    }
    const models = [config.imageModel, ...config.imageFallbackModels];
    let saved = false;
    for (const model of models) {
      try {
        const response = await ai.generateContent({
          model,
          contents: `${subject} ${PHONE_LOOK}`,
          config: {
            responseModalities: ["TEXT", "IMAGE"],
            imageConfig: { aspectRatio: "4:5" },
            httpOptions: { timeout: 90_000, retryOptions: { attempts: 1 } },
          },
        });
        const part = response.candidates?.[0]?.content?.parts?.findLast((p) => p.inlineData?.data && !p.thought);
        if (!part?.inlineData?.data) throw new Error("no image returned");
        const file = path.join(OUT_DIR, `${id}-before.jpg`);
        const jpeg = await sharp(Buffer.from(part.inlineData.data, "base64"))
          .resize(1080, 1350, { fit: "cover" })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer();
        await writeFile(file, jpeg);
        console.log(`✔ ${id} (${model}) → ${path.relative(process.cwd(), file)}`);
        saved = true;
        break;
      } catch (error) {
        console.warn(`  ${id}: ${model} failed — ${sanitiseErrorMessage(error)}`);
      }
    }
    if (!saved) process.exitCode = 1;
  }
}

main();
