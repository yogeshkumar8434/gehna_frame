import { BLOG_POSTS } from "@/content/blog";
import { JEWELLERY_PAGES } from "@/content/jewellery-pages";
import { site } from "@/content/site";
import { JEWELLERY_CATEGORIES, PHOTO_FORMATS } from "@/lib/agent/photo-options";
import { PHOTOGRAPHY_STYLES } from "@/lib/agent/photography-styles";
import { loadBillingConfig, TRIAL_ON_STATIC_PAGES } from "@/lib/billing/config";

/**
 * /llms.txt (https://llmstxt.org): a plain summary of GehnaFrame for AI
 * assistants and search tools. Optional, not a ranking factor. Everything
 * comes from the same config the site uses, so prices and styles stay current.
 */
export function GET() {
  const { plans, trial, resolution, freeSignupCredits } = loadBillingConfig();
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.name} is an AI jewellery photography web app for jewellery businesses in India. A seller uploads one clear photo of a piece, chooses a photography style and a format, and gets a new ${resolution} photograph of the same piece: worn by a model or as a product shot. The site is in English and Hindi.`,
    "",
    "## Key facts",
    `- Styles: ${Object.values(PHOTOGRAPHY_STYLES).map((s) => `${s.name} (${s.withModel ? "with a model" : "product only"})`).join("; ")}.`,
    `- Jewellery types: ${Object.values(JEWELLERY_CATEGORIES).map((c) => c.label).join(", ")}.`,
    `- Photo formats: ${Object.values(PHOTO_FORMATS).map((f) => `${f.label} (${f.aspectRatio})`).join(", ")}.`,
    `- Pricing: one-time credit packs in Indian rupees, no subscription. One finished photo uses one credit and credits never expire.${freeSignupCredits > 0 ? ` New accounts get ${freeSignupCredits} free photos (with a GehnaFrame watermark) once their email is verified.` : ""}${trial.enabled && TRIAL_ON_STATIC_PAGES ? ` A first-purchase trial pack: ${trial.credits} photos for ${inr(trial.priceInr)}.` : ""} Packs: ${plans.map((p) => `${p.name} ${inr(p.priceInr)} for ${p.credits} photos`).join("; ")}.`,
    "- If a photo can't be created, its credit is returned automatically.",
    `- Contact: ${site.email}`,
    "",
    "## Pages",
    `- [Home](${site.url}/): what ${site.name} does, examples, styles, pricing and FAQ`,
    `- [Pricing](${site.url}/pricing): credit packs and pricing questions`,
    `- [How it works](${site.url}/how-it-works): step-by-step guide`,
    `- [AI jewellery photoshoot by type](${site.url}/ai-jewellery-photoshoot)`,
    ...JEWELLERY_PAGES.map((p) => `- [${p.slug.replace(/-/g, " ")}](${site.url}/ai-jewellery-photoshoot/${p.slug})`),
    `- [Hindi site](${site.url}/hi)`,
    `- [Contact](${site.url}/contact)`,
    "",
    "## Guides",
    ...BLOG_POSTS.map((p) => `- [${p.h1}](${site.url}/blog/${p.slug}): ${p.description}`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
