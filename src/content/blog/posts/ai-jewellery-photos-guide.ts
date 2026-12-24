import type { BlogPost } from "../types";

const post: BlogPost = {
  slug: "ai-jewellery-photos-guide",
  title: "How to Create Professional Jewellery Photos Using AI",
  description:
    "A practical guide to AI jewellery photography: what it does, how to prepare your photo, pick a style and size, and check every detail before you publish.",
  h1: "How to create professional jewellery photos using AI",
  published: "2026-12-13",
  updated: "2026-12-13",
  author: "GehnaFrame Studio Team",
  readingMinutes: 8,
  heroPair: "jhumka",
  intro: [
    "Good photos sell jewellery. A customer scrolling on Instagram, a WhatsApp catalogue or a website cannot hold the piece, so the photo has to show the metal, the stones, the size and how it looks when worn. Until recently that meant booking a photographer, a studio and often a model for every new design.",
    "AI jewellery photography gives smaller jewellers and online sellers another option. This guide explains what an AI jewellery photo generator actually does, how to get a good result from it, and where you still need your own judgement before a photo goes live.",
  ],
  blocks: [
    { type: "h2", text: "What AI jewellery photography actually does", id: "what-it-does" },
    {
      type: "p",
      text: "An AI jewellery photo tool does not edit your photo in the usual sense. It treats your photo as a reference for the piece and creates a new photograph around it: a model wearing the jewellery, or the piece alone on a studio surface, with planned light, background and framing.",
    },
    {
      type: "p",
      text: "In GehnaFrame, this happens in two stages. First the AI studies your photo to work out what the piece is (a jhumka, a kada, a solitaire ring), its metal colour, its stones and its design details. Then it writes a short photography plan, much like a jewellery photographer would: where the piece is worn, how close the camera is, what the model wears, and how the light falls. Only after that is the new image created, at 2K resolution. You can read the full flow on our [how it works](/how-it-works) page.",
    },
    {
      type: "p",
      text: "The important idea is that the jewellery is meant to stay the same. Everything around it changes: the setting, the wardrobe, the light. The piece itself should keep its design, stones, metal colour and proportions. That is also why checking the result matters, which we come to below.",
    },

    { type: "h2", text: "What you need before you start", id: "what-you-need" },
    {
      type: "p",
      text: "You do not need a camera, lights or a studio. You need one clear photo of the piece taken on a phone, and a few minutes. The better that photo is, the better the AI can understand the design. A good input photo usually has these qualities:",
    },
    {
      type: "ul",
      items: [
        "**One piece, or one matching set, per photo.** A tray of ten rings gives the AI no clear subject.",
        "**The whole design is visible.** Lay a necklace open, show the front of a pendant, keep both earrings of a pair in frame.",
        "**Sharp focus on the piece.** Blur in the input means the AI has to guess at details.",
        "**Even, natural light.** Daylight near a window shows true gold colour and stone detail better than a yellow shop bulb.",
        "**A file the app accepts.** GehnaFrame takes JPG, PNG and WebP images up to 8 MB.",
      ],
    },
    {
      type: "p",
      text: "A messy background is less of a problem than most people expect, because the background is replaced. A calculator or a price tag beside the piece will not end up in the final photo. What matters is that the jewellery itself is clear. Our guide on [photographing gold jewellery with a phone](/blog/photograph-gold-jewellery-with-phone) covers light, focus and angles in detail.",
    },

    { type: "h2", text: "Step by step: from phone photo to finished image", id: "step-by-step" },
    {
      type: "ol",
      items: [
        "**Clean the piece.** Wipe off fingerprints and dust with a soft cloth. Small marks on polished gold are easy to miss on a phone screen and easy to see in a 2K image.",
        "**Take the photo.** Use daylight, tap to focus on the piece, and take two or three shots so you can choose the sharpest one.",
        "**Upload it and choose the jewellery type if you like.** You can tell GehnaFrame it is a necklace, earrings, a ring, bangles, a maang tikka, a payal and so on, or leave it to the AI to decide.",
        "**Pick one of the six styles.** Each style is a complete art direction: palette, wardrobe, setting, light and mood. More on choosing below.",
        "**Pick the size.** Catalogue portrait, square post, story or banner, depending on where the photo will be used.",
        "**Wait about a minute, then compare.** The result appears beside your original photo so you can check the details before you download it.",
      ],
    },
    {
      type: "beforeAfter",
      pair: "jhumka",
      caption:
        "Left: a sample phone snapshot of temple jhumkas held in an open palm in a busy shop. Right: the unretouched GehnaFrame result in the Bridal Heritage style, with the same jhumka worn by a model in a maroon and gold outfit.",
    },

    { type: "h2", text: "Choosing the right style for the piece", id: "choosing-a-style" },
    {
      type: "p",
      text: "The style decides the mood of the photo. Five of the six styles show the piece worn by a model in a close-up; one is a product-only studio shot with no model at all. A simple way to choose is to match the style to the piece and to the customer you want to reach.",
    },
    {
      type: "table",
      rows: [
        ["Style", "What the photo looks like", "Often suits"],
        ["Modern Elegant", "Clean studio light, soft neutral tones, minimal clothing", "Diamond pendants, minimal rings, everyday and contemporary gold"],
        ["Royal Rajasthan", "Antique gold, deep maroon silks, warm directional light", "Kundan, polki, meenakari and temple jewellery"],
        ["Bridal Heritage", "Red bridal silk, dupatta, mehendi, festive warm light", "Bridal sets, chokers, rani haar, maang tikka, kadas"],
        ["Cinematic High Jewellery", "Dark jewel-toned background, sculpted dramatic light", "Statement diamonds, coloured stones, cocktail rings"],
        ["Quiet Luxury Lifestyle", "Natural window light, linen and warm neutral textures", "Fine chains, studs, stackable rings, light bangles"],
        ["Signature Product Studio", "No model: the piece alone on a premium surface, sharp macro detail", "Any piece, especially to show settings and craftsmanship"],
      ],
    },
    {
      type: "p",
      text: "These are suggestions, not rules. A plain gold kada can look right in Royal Rajasthan for a festive post and in Quiet Luxury Lifestyle for an everyday-wear campaign. If you are photographing a whole collection, see the pages for [necklaces and chokers](/ai-jewellery-photoshoot/necklace) and [bridal jewellery](/ai-jewellery-photoshoot/bridal-jewellery) for the styles that usually work best for each.",
    },
    {
      type: "tip",
      title: "Make two versions of your best pieces",
      text: "For a hero product, create one model-worn photo and one Signature Product Studio photo. The model shot shows scale and how it looks when worn; the product shot shows the craftsmanship up close. Many product pages use both.",
    },

    { type: "h2", text: "Picking the right size for where the photo will go", id: "picking-a-size" },
    {
      type: "p",
      text: "A photo framed for a website product page will not always crop well into an Instagram story. It is better to choose the shape before the photo is made, so the AI frames the jewellery for that shape. GehnaFrame offers four sizes:",
    },
    {
      type: "table",
      rows: [
        ["Size", "Shape", "Good for"],
        ["Catalogue", "4:5 portrait", "Website product pages, marketplaces, Instagram feed"],
        ["Instagram post", "1:1 square", "Feed posts and WhatsApp catalogue items"],
        ["Story / Reel", "9:16 tall", "Instagram stories and reels, WhatsApp status"],
        ["Banner", "16:9 wide", "Website banners and ads"],
      ],
    },
    {
      type: "p",
      text: "Each size is a separate photo. If you need the same piece as a square post and as a story, create both. For more on sizes and catalogue habits, read our guide to [jewellery photos for Instagram and WhatsApp](/blog/jewellery-photos-for-instagram-whatsapp).",
    },

    { type: "h2", text: "Checking accuracy before you publish", id: "checking-accuracy" },
    {
      type: "p",
      text: "This is the step that separates professional use from careless use. The AI is instructed to keep the design, stones, metal colour and proportions unchanged. But AI image models can still make mistakes, especially on very fine work, so treat every result as a draft until you have checked it against the real piece.",
    },
    {
      type: "ul",
      items: [
        "**Count the stones and drops.** Compare the number of stones, pearls and hanging drops with your original.",
        "**Check the metal colour.** Yellow gold should look like yellow gold, not rose gold, and an antique finish should stay antique.",
        "**Check shape and size.** A jhumka should be in proportion to the ear, a kada to the wrist.",
        "**Check the details that customers ask about.** Meenakari colours, engraving patterns, the shape of a kundan setting.",
      ],
    },
    {
      type: "p",
      text: "If anything important has changed, do not publish that photo. Try again with a clearer input photo or a different style. A customer who receives a piece that does not match the photo loses trust quickly, and that costs far more than one extra attempt.",
    },
    {
      type: "p",
      text: "Two more points of good practice. Only upload photos you have the right to use: your own photos of your own stock, not images copied from another jeweller or a supplier's website without permission. And keep a plain, real photo or a short video of each piece ready, so you can send it when a customer asks to see the actual item before buying.",
    },

    { type: "h2", text: "When AI photos make sense, and when a photoshoot is still better", id: "ai-or-photoshoot" },
    {
      type: "p",
      text: "AI photography is most useful when you have many pieces and need consistent, good-looking images quickly: new arrivals, festive collections, catalogue updates, daily social posts. It removes the cost and coordination of booking a model and studio for every design.",
    },
    {
      type: "p",
      text: "A traditional shoot still has a place. If you are building a brand campaign around a specific face, need video, or want to show the exact weight and movement of a heavy bridal set on a real person, a photographer is the right choice. A practical mix is to use both: AI photos for the everyday catalogue, a planned shoot for the few campaigns a year that need it.",
    },

    { type: "h2", text: "How credits and cost work", id: "credits-and-cost" },
    {
      type: "p",
      text: "GehnaFrame uses credits instead of a subscription. Each finished photo uses one credit, and you buy credits in one-time packs. Credits never expire, so you can buy a pack before the wedding season and use it over several months. If a photo cannot be created, its credit is returned automatically. New accounts get 2 free photos (with a GehnaFrame watermark) once their email is verified. Current pack sizes and prices are on the [pricing page](/pricing).",
    },
    {
      type: "cta",
      text: "Try it with one of your own pieces: upload a clear phone photo, pick a style and compare the result with your original.",
      label: "Create your first photo",
      href: "/sign-up",
    },
  ],
  faqs: [
    {
      q: "Is AI jewellery photography good enough for a real online store?",
      a: "It can be, as long as you check every result against the real piece before publishing. The photos are created at 2K resolution and framed for product pages, catalogues and social posts. The responsibility for accuracy stays with the seller, so compare stones, metal colour and shape before you use an image.",
    },
    {
      q: "Will the AI change my jewellery design?",
      a: "GehnaFrame is instructed to keep the design, stones, metal colour and proportions unchanged, and shows each result beside your original so you can compare. If you notice a change in an important detail, do not use that photo. Try again with a sharper input photo or another style.",
    },
    {
      q: "Can I photograph a full bridal set in one image?",
      a: "Yes. Upload one necklace or one matching set per photo, with all pieces clearly visible. The AI frames the photo wide enough to show every piece. Bridal Heritage and Royal Rajasthan are the usual choices for wedding jewellery.",
    },
    {
      q: "Do I need to remove the background from my photo first?",
      a: "No. The background is replaced in the new photo, so a shop counter or a hand is fine. What matters is that the jewellery itself is sharp, well lit and fully visible.",
    },
  ],
  related: ["photograph-gold-jewellery-with-phone", "jewellery-photos-for-instagram-whatsapp"],
};

export default post;
