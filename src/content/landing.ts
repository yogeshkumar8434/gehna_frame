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
import { showcase, type ShowcaseImage } from "./media";

/* ------------------------------------------------------------------ Hero */

export const hero = {
  eyebrow: "AI jewellery photography",
  headline: ["Your jewellery deserves", "a beautiful frame."] as const,
  subheadline: "Transform everyday jewellery photos into extraordinary product imagery with AI.",
  description:
    "Create premium jewellery photos for your online store, catalogue and campaigns — without arranging a traditional photoshoot.",
  primaryCta: "Create Your First Photoshoot",
  secondaryCta: { label: "Explore the Gallery", href: "#gallery" },
  supportingLine: "Made for jewellery brands and independent sellers.",
  image: showcase.jhumka,
};

/* ------------------------------------------------------ Before / after */

export type ComparisonPair = {
  id: string;
  label: string;
  before: ShowcaseImage;
  after: ShowcaseImage;
};

/** Only genuine matched pairs: the `after` was generated from the `before`. */
export const comparisonPairs: ComparisonPair[] = [
  { id: "haar", label: "Kundan haar", before: showcase.haarBefore, after: showcase.haar },
  { id: "pendant", label: "Cloud pendant", before: showcase.pendantBefore, after: showcase.pendant },
];

/* -------------------------------------------------------- How it works */

export type Step = { number: string; title: string; body: string; icon: LucideIcon };

export const steps: Step[] = [
  {
    number: "01",
    title: "Upload your jewellery",
    body: "Start with a clear photograph of your jewellery.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Let AI create the photoshoot",
    body: "Our AI analyses the product and creates an elegant jewellery-focused composition.",
    icon: Aperture,
  },
  {
    number: "03",
    title: "Preview and download",
    body: "Review your finished image and download it for your brand.",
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
export const gallery: GalleryItem[] = [
  { kind: "image", image: showcase.haar, type: "Kundan haar", style: "Heritage editorial" },
  { kind: "image", image: showcase.jhumka, type: "Jhumka earrings", style: "Bridal heritage profile" },
  { kind: "placeholder", type: "Bangles & kadas", note: "Traditional bangle stacks and kadas" },
  { kind: "image", image: showcase.ring, type: "Solitaire ring", style: "Organic modern close-up" },
  { kind: "placeholder", type: "Bridal sets", note: "Complete bridal jewellery looks" },
  { kind: "image", image: showcase.pendant, type: "Pendant necklace", style: "Minimalist fine jewellery" },
];

/* ------------------------------------------------------------ Benefits */

export type Benefit = { title: string; body: string };

export const benefits: Benefit[] = [
  {
    title: "No studio booking required",
    body: "Work from a clear photo of the piece you already have — no studio, lighting rig or set to arrange.",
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
    body: "Selects where and how the piece is worn — finger, wrist, earlobe, collarbone — and frames it tightly.",
    icon: Aperture,
  },
  {
    title: "Jewellery over the model",
    body: "Models are styled to support the piece: hair, fabric and hands are kept clear of the design.",
    icon: Gem,
  },
  {
    title: "Styling adapted to each piece",
    body: "Wardrobe, background and light change with the product — heritage silk for Kundan, soft neutrals for fine jewellery.",
    icon: Palette,
  },
  {
    title: "Traditional and modern aesthetics",
    body: "Built for Indian jewellery — temple, Kundan and polki work — as well as contemporary minimal designs.",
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
 * image shown in this section (from its run report in /output). Shortened for display.
 */
export const planExcerpt = {
  image: showcase.pendant,
  rows: [
    { label: "Detected", value: "Pendant necklace · yellow gold" },
    { label: "Aesthetic", value: "Modern minimalist fine-jewellery editorial" },
    { label: "Framing", value: "Collarbone · macro close-up, 100mm" },
    { label: "Wardrobe", value: "Matte champagne cowl-neck, kept low in frame" },
    { label: "Light", value: "Diffused softbox key for crisp facet reflections" },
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

export type Plan = {
  id: "starter" | "growth" | "studio";
  name: string;
  audience: string;
  /** Monthly price in INR. `null` until confirmed — renders "Pricing coming soon". */
  priceInr: number | null;
  /** Image credits per month. `null` until confirmed. */
  creditsPerMonth: number | null;
  /** Confirmed inclusions only. Leave empty until finalised. */
  features: string[];
  recommended?: boolean;
};

/**
 * Pricing is NOT finalised. Do not add numbers or features here until the
 * business has confirmed them; the UI handles `null` gracefully.
 */
export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    audience: "For independent sellers presenting their first collections.",
    priceInr: null,
    creditsPerMonth: null,
    features: [],
  },
  {
    id: "growth",
    name: "Growth",
    audience: "For online stores refreshing product imagery regularly.",
    priceInr: null,
    creditsPerMonth: null,
    features: [],
    recommended: true,
  },
  {
    id: "studio",
    name: "Brand / Studio",
    audience: "For jewellery brands with larger catalogues and campaigns.",
    priceInr: null,
    creditsPerMonth: null,
    features: [],
  },
];

/* ----------------------------------------------------------------- FAQ */

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
  {
    question: "What is GehnaFrame?",
    answer:
      "GehnaFrame is an AI photography tool for jewellery businesses. You upload a photo of a piece, and it creates a new, professional-looking photograph of that jewellery being worn — framed as a close-up so the piece stays the focus.",
  },
  {
    question: "How does AI jewellery photography work?",
    answer:
      "First, the AI studies your photo to identify the type of jewellery, its metal, stones and design details. It then plans a suitable photograph — where the piece is worn, camera distance, lighting, wardrobe and background — and generates a new image using your photo as the product reference. An automated check then reviews the result, and you can compare it with your original before downloading.",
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
      "The AI uses your photo as the reference and is instructed to keep the design, stones, metal colour and proportions unchanged. Even so, AI-generated images can differ from the real piece in small details. Always check each image against the original product before publishing it.",
  },
  {
    question: "How do image credits work?",
    answer:
      "GehnaFrame plans will be based on image credits. Prices, credit allowances and how credits are used are still being finalised, and will be published on this page before paid plans launch.",
  },
];

/* ----------------------------------------------------------- Final CTA */

export const finalCta = {
  headline: "Your next jewellery photoshoot starts with a single image.",
  body: "Give your products the presentation they deserve.",
  cta: "Start Creating",
  image: showcase.ring,
};
