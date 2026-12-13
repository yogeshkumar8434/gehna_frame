import type { showcasePairs } from "@/content/media";

/**
 * Blog articles are typed data (no CMS): each post is a module under
 * src/content/blog/posts/ and is rendered by src/app/blog/[slug]/page.tsx.
 *
 * Inline links inside any text use Markdown style: [anchor text](/path) for
 * internal pages or [anchor text](https://...) for external references.
 * **bold** is supported too. Nothing else is parsed.
 */
export type ShowcasePairId = keyof typeof showcasePairs;

export type BlogBlock =
  | { type: "p"; text: string }
  /** Section heading. `id` is the anchor for the table of contents (kebab-case, unique in the post). */
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  /** A highlighted practical tip. */
  | { type: "tip"; title: string; text: string }
  /** A real before/after pair from our showcase (the seller's phone photo and the GehnaFrame result). */
  | { type: "beforeAfter"; pair: ShowcasePairId; caption: string }
  /** A simple table: first row is the header. */
  | { type: "table"; rows: string[][] }
  /** Inline call to action. `href` is an internal path. */
  | { type: "cta"; text: string; label: string; href: string };

export type BlogPost = {
  slug: string;
  /** <title>, at most ~60 characters, without the brand (the template adds " | GehnaFrame"). */
  title: string;
  /** Meta description, 120 to 155 characters. */
  description: string;
  /** The visible H1 (can be longer and more natural than the title). */
  h1: string;
  /** ISO dates (YYYY-MM-DD). Only change `updated` for a meaningful content change. */
  published: string;
  updated: string;
  /** Genuine editorial attribution. */
  author: string;
  /** Short reading time in minutes. */
  readingMinutes: number;
  /** The before/after pair shown at the top (also the social/OG image). */
  heroPair: ShowcasePairId;
  /** 1 or 2 short paragraphs under the H1. */
  intro: string[];
  blocks: BlogBlock[];
  /** Optional questions at the end (rendered as an FAQ section). */
  faqs?: { q: string; a: string }[];
  /** Slugs of related posts. */
  related?: string[];
};
