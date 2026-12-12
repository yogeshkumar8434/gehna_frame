import {
  Aperture,
  Camera,
  Download,
  Eye,
  Gem,
  Layers,
  Palette,
  ScanSearch,
  type LucideIcon,
} from "lucide-react";
import { showcasePairs, type ShowcaseImage, type ShowcasePair } from "./media";

/* ------------------------------------------------------------------ Hero */

export const hero = {
  eyebrow: "AI jewellery photography",
  headline: ["Your jewellery deserves", "a beautiful frame."] as const,
  subheadline: "Transform everyday jewellery photos into extraordinary product imagery with AI.",
  description:
    "Create premium jewellery photos for your online store, catalogue and campaigns, without arranging a traditional photoshoot.",
  primaryCta: "Create Your First Photoshoot",
  secondaryCta: { label: "Explore the Gallery", href: "#gallery" },
  supportingLine: "Made for jewellery brands and independent sellers.",
  /** Shown side by side: the phone photo that was uploaded, and what GehnaFrame made from it. */
  pair: showcasePairs.jhumkaRoyal as ShowcasePair,
};

/* ------------------------------------------------------ Before / after */

export type ComparisonPair = {
  id: string;
  label: string;
  style: string;
  before: ShowcaseImage;
  after: ShowcaseImage;
};

/** Only genuine matched pairs: the `after` was generated from the `before`. */
export const comparisonPairs: ComparisonPair[] = (["ring", "choker", "kada", "pendant", "studs"] as const).map((id) => ({
  id,
  label: showcasePairs[id].piece,
  style: showcasePairs[id].style,
  before: showcasePairs[id].before,
  after: showcasePairs[id].after,
}));

/* -------------------------------------------------------- How it works */

export type Step = { number: string; title: string; body: string; icon: LucideIcon };

/** The real example used to illustrate the three steps (same piece in every step). */
export const stepsExample = showcasePairs.jhumka as ShowcasePair;

export const steps: Step[] = [
  {
    number: "01",
    title: "Upload your jewellery",
    body: "A clear phone photo is enough. On a counter, in your hand, anywhere.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Pick a style, let AI shoot it",
    body: "Choose one of six photography styles. GehnaFrame studies the piece and plans the model, light and setting around it.",
    icon: Aperture,
  },
  {
    number: "03",
    title: "Preview and download",
    body: "Compare it with your original, then download it for your store, catalogue or social posts.",
    icon: Download,
  },
];

/* ------------------------------------------------------------- Gallery */

export type GalleryItem =
  | { kind: "image"; image: ShowcaseImage; type: string; style: string }
  | { kind: "placeholder"; type: string; note: string };

/**
 * Six portrait tiles in a 3-column editorial grid (middle column offset).
 * Replace placeholders with real, approved outputs as they become available:
 * change `kind` to "image" and add an `image` from `media.ts`.
 */
export const gallery: GalleryItem[] = (["choker", "jhumka", "kada", "ring", "pendant", "studs"] as const).map((id) => ({
  kind: "image" as const,
  image: showcasePairs[id].after,
  type: showcasePairs[id].piece,
  style: showcasePairs[id].style,
}));

/* ------------------------------------------------------------ Benefits */

export type Benefit = { title: string; body: string };

export const benefits: Benefit[] = [
  {
    title: "No studio booking required",
    body: "Work from a clear photo of the piece you already have. No studio, lighting rig or set to arrange.",
  },
  {
    title: "No model shoot to coordinate",
    body: "See your jewellery worn in an elegant close-up without scheduling models, stylists and photographers.",
  },
  {
    title: "Jewellery-first compositions",
    body: "Framing, light and focus are planned around the piece, so the craftsmanship stays the subject.",
  },
  {
    title: "Professional-looking visuals",
    body: "Studio-style lighting, natural skin texture and refined styling for imagery that feels considered.",
  },
  {
    title: "Made for ecommerce and marketing",
    body: "Portrait-format images suited to product pages, catalogues and social campaigns.",
  },
  {
    title: "A simple workflow",
    body: "Upload, wait for the result, review, download. No prompts to write and no design tools to learn.",
  },
];

/* ------------------------------------------------------ Why GehnaFrame */

export type Differentiator = { title: string; body: string; icon: LucideIcon };

export const differentiators: Differentiator[] = [
  {
    title: "Understands jewellery types",
    body: "Recognises pieces from solitaire rings and pendants to jhumkas, haars, kadas and maang tikkas.",
    icon: ScanSearch,
  },
  {
    title: "Chooses the right close-up",
    body: "Decides where and how the piece is worn (finger, wrist, earlobe or collarbone) and frames it tightly.",
    icon: Aperture,
  },
  {
    title: "Jewellery over the model",
    body: "Models are styled to support the piece: hair, fabric and hands are kept clear of the design.",
    icon: Gem,
  },
  {
    title: "Styling adapted to each piece",
    body: "Wardrobe, background and light change with the product: heritage silk for Kundan, soft neutrals for fine jewellery.",
    icon: Palette,
  },
  {
    title: "Traditional and modern aesthetics",
    body: "Built for Indian jewellery, from temple, Kundan and polki work to contemporary minimal designs.",
    icon: Layers,
  },
  {
    title: "Easy to review",
    body: "See the original beside the result and compare details before you download or publish.",
    icon: Eye,
  },
];

/**
 * Excerpt of the photography plan the GehnaFrame agent wrote for the pendant
 * image shown in this section (from its run report). Shortened for display.
 */
export const planExcerpt = {
  image: showcasePairs.pendant.after,
  rows: [
    { label: "Detected", value: "Pendant necklace · yellow gold" },
    { label: "Aesthetic", value: "Quiet-luxury lifestyle editorial" },
    { label: "Framing", value: "Collarbone · macro close-up, 100mm" },
    { label: "Wardrobe", value: "Oat-white linen shirt, open at the neck" },
    { label: "Light", value: "Soft side window light to lift the emerald" },
  ],
};

/* -------------------------------------------------------- Testimonials */

export type Testimonial = {
  quote: string;
  name: string;
  brand: string;
  role: string;
  /** Optional portrait from src/assets. */
  photo?: ShowcaseImage;
};

/**
 * Add only genuine testimonials with the customer's written permission.
 * While this list is empty the section shows an early-access invitation.
 *
 * Example shape (do NOT publish placeholder quotes):
 * { quote: "…", name: "Full Name", brand: "Brand Name", role: "Founder" }
 */
export const testimonials: Testimonial[] = [];

/* ------------------------------------------------------------- Pricing */
// Plan names and copy live in ./plans.ts; prices and credits come from env
// (see src/lib/billing/config.ts).

/* ----------------------------------------------------------------- FAQ */

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
  {
    question: "What is GehnaFrame?",
    answer:
      "GehnaFrame is an AI photography tool for jewellery businesses. You upload a photo of a piece, and it creates a new, professional-looking photograph of that jewellery being worn, framed as a close-up so the piece stays the focus.",
  },
  {
    question: "How does AI jewellery photography work?",
    answer:
      "First, the AI studies your photo to identify the type of jewellery, its metal, stones and design details. It then plans a suitable photograph, deciding where the piece is worn, the camera distance, lighting, wardrobe and background, and generates a new image using your photo as the product reference. You can then compare it with your original before downloading.",
  },
  {
    question: "What jewellery types are supported?",
    answer:
      "GehnaFrame is designed for wearable jewellery, including rings, necklaces, pendants, haars, earrings and jhumkas, bangles and kadas, maang tikkas, nose rings, anklets and waist chains. If a photo doesn't clearly show a jewellery piece, it will tell you rather than guess.",
  },
  {
    question: "Do I need a professional camera?",
    answer:
      "No. A clear, well-lit phone photo works. For the best results, photograph one piece at a time, keep it in sharp focus, and make sure the whole design is visible. JPG, PNG and WebP images up to 8 MB are accepted.",
  },
  {
    question: "Can I use the images for my online store?",
    answer:
      "GehnaFrame is built to create imagery for product pages, catalogues and marketing. Our formal terms of use are still being finalised and will be published before paid plans launch. Whatever you publish, please make sure it represents the product you are selling accurately.",
  },
  {
    question: "How accurate will the jewellery details be?",
    answer:
      "The AI uses your photo as the reference and is instructed to keep the design, stones, metal colour and proportions unchanged. Every result is shown next to your original photo, so you can compare the details at a glance before you download.",
  },
  {
    question: "How do image credits work?",
    answer:
      "Each successfully created photo uses one image credit. Monthly plans add a fresh batch of credits every month, and unused plan credits roll over. You can buy a one-time top-up pack whenever you run low, and top-up credits never expire. If a photo can't be created, its credit is returned automatically, and automatic retries never cost extra.",
  },
  {
    question: "Are there any extra charges?",
    answer:
      "No. The price shown on the plan or pack is the full amount you pay at checkout, in Indian rupees. Monthly plans renew automatically each month until you cancel, and you can cancel any time from your billing page. Trial and top-up packs are one-time payments with no subscription.",
  },
  {
    question: "Can I get a refund?",
    answer:
      "All payments for plans and top-ups are final and non-refundable, because credits are added to your account straight away. If a photo can't be created, its credit is returned automatically, and if you're not happy with a result, contact us at hello@gehnaframe.in and our team will work with you on it. See our Cancellation & Refund Policy for full details.",
  },
];

/* ----------------------------------------------------------- Final CTA */

export const finalCta = {
  headline: "Your next jewellery photoshoot starts with a single image.",
  body: "Give your products the presentation they deserve.",
  cta: "Start Creating",
  pair: showcasePairs.choker as ShowcasePair,
};
