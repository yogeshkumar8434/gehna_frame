/**
 * Generate the small preview pictures shown on each style card in /create.
 *
 *   npm run previews:styles                 # all styles
 *   npm run previews:styles -- royal_rajasthan quiet_luxury
 *
 * Images are created from text prompts only (no reference or third-party
 * photos), resized to 640×800 and saved as WebP in src/assets/styles/.
 * Review every image before committing it.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { loadAgentConfig } from "../src/lib/agent/config";
import { sanitiseErrorMessage } from "../src/lib/agent/errors";
import { isStyleId, PHOTOGRAPHY_STYLES, STYLE_IDS, styleBrief, type StyleId } from "../src/lib/agent/photography-styles";

const OUT_DIR = path.resolve("src/assets/styles");

const SUBJECT: Record<StyleId, string> = {
  modern_elegant:
    "Tight close-up of an Indian woman's ear, jawline and neck in three-quarter profile, wearing a gold drop earring with a pearl and a fine gold necklace; the jewellery fills much of the frame and is sharp and clearly visible.",
  royal_rajasthan:
    "Portrait of an Indian woman in a deep maroon silk saree wearing an ornate gold kundan choker necklace; the necklace is the hero, sharp and clearly visible.",
  bridal_heritage:
    "Close portrait of an Indian bride in a red and gold dupatta wearing a gold polki necklace and matching earrings; the jewellery is the hero, sharp and clearly visible.",
  cinematic_luxury:
    "Dramatic close portrait of a woman in black wearing a diamond and emerald necklace; strong sculpted light makes the stones sparkle; the necklace is the hero.",
  quiet_luxury:
    "Natural candid close-up of a woman's hand with a fine gold ring and thin bracelet, resting on soft linen near a window; the jewellery is the hero.",
  signature_studio:
    "Macro product photograph of a single gold ring with a central diamond on a smooth stone surface; no person, no hands, no body parts.",
};

function promptFor(id: StyleId) {
  return [
    "Create an original, photorealistic luxury jewellery photograph to use as a small style thumbnail.",
    SUBJECT[id],
    "",
    styleBrief(PHOTOGRAPHY_STYLES[id]),
    "",
    "Vertical 4:5 composition. No text, logos, watermarks or borders. Do not imitate any real brand, campaign or person.",
  ].join("\n");
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set (add it to .env.local).");

  const requested = process.argv.slice(2);
  const unknown = requested.filter((id) => !isStyleId(id));
  if (unknown.length) throw new Error(`Unknown style(s): ${unknown.join(", ")}. Choose from: ${STYLE_IDS.join(", ")}`);
  const ids = (requested.length ? requested : STYLE_IDS) as StyleId[];

  const config = loadAgentConfig();
  const models = [config.imageModel, ...config.imageFallbackModels];
  const client = new GoogleGenAI({ apiKey });
  await mkdir(OUT_DIR, { recursive: true });

  for (const id of ids) {
    let saved = false;
    for (const model of models) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: [{ role: "user", parts: [{ text: promptFor(id) }] }],
          config: {
            responseModalities: ["TEXT", "IMAGE"],
            candidateCount: 1,
            imageConfig: { aspectRatio: "4:5", imageSize: "1K" },
            httpOptions: { timeout: 120_000, retryOptions: { attempts: 2 } },
          },
        });
        const part = response.candidates?.[0]?.content?.parts
          ?.filter((p) => p.inlineData?.data && !p.thought)
          .at(-1);
        if (!part?.inlineData?.data) throw new Error("No image returned.");

        const file = path.join(OUT_DIR, `${id}.webp`);
        const webp = await sharp(Buffer.from(part.inlineData.data, "base64"))
          .resize(640, 800, { fit: "cover" })
          .webp({ quality: 78 })
          .toBuffer();
        await writeFile(file, webp);
        console.log(`✓ ${id} (${model}) → ${path.relative(process.cwd(), file)} ${(webp.length / 1024).toFixed(0)} KB`);
        saved = true;
        break;
      } catch (error) {
        console.warn(`✗ ${id} with ${model}: ${sanitiseErrorMessage(error)}`);
      }
    }
    if (!saved) process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(sanitiseErrorMessage(error));
    process.exitCode = 1;
  })
  .then(() => process.exit());
