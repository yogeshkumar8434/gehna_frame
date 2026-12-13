import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { BLOG_POSTS, findBlogPost } from "./index";
import type { BlogPost } from "./types";

/** Internal pages a post may link to (besides other posts at /blog/<slug>). */
const ALLOWED_PATHS = new Set([
  "/",
  "/how-it-works",
  "/pricing",
  "/sign-up",
  "/ai-jewellery-photoshoot",
  "/ai-jewellery-photoshoot/necklace",
  "/ai-jewellery-photoshoot/earrings",
  "/ai-jewellery-photoshoot/rings",
  "/ai-jewellery-photoshoot/bangles",
  "/ai-jewellery-photoshoot/pendants",
  "/ai-jewellery-photoshoot/bridal-jewellery",
]);

/**
 * Showcase pair ids, read from media.ts as text: importing it would pull in
 * .webp image imports that plain Node cannot load.
 */
const SHOWCASE_IDS = (() => {
  const source = readFileSync(new URL("../media.ts", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("export const showcasePairs = {"));
  return new Set([...body.matchAll(/^ {2}(\w+): \{/gm)].map((match) => match[1]));
})();

/** Every string anywhere in a post. */
function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === "object") return Object.values(value).flatMap(allStrings);
  return [];
}

function internalLinks(post: BlogPost): string[] {
  return allStrings(post)
    .flatMap((text) => [...text.matchAll(/\]\((\/[^)]*)\)/g)].map((match) => match[1]))
    .concat(post.blocks.flatMap((block) => (block.type === "cta" ? [block.href] : [])));
}

const slugs = new Set(BLOG_POSTS.map((post) => post.slug));

describe("blog posts", () => {
  it("has unique slugs and finds each post by slug", () => {
    assert.equal(slugs.size, BLOG_POSTS.length);
    for (const post of BLOG_POSTS) assert.equal(findBlogPost(post.slug), post);
    assert.equal(findBlogPost("does-not-exist"), undefined);
  });

  it("is sorted newest first", () => {
    const dates = BLOG_POSTS.map((post) => post.published);
    assert.deepEqual(dates, [...dates].sort().reverse());
  });

  it("found the showcase pair ids", () => {
    assert.ok(SHOWCASE_IDS.has("jhumka") && SHOWCASE_IDS.has("ring"), [...SHOWCASE_IDS].join(","));
  });

  for (const post of BLOG_POSTS) {
    describe(post.slug, () => {
      it("has a title of at most 60 characters", () => {
        assert.ok(post.title.length <= 60, `${post.title.length}: ${post.title}`);
      });

      it("has a description of 120 to 155 characters", () => {
        const { length } = post.description;
        assert.ok(length >= 120 && length <= 155, `${length}: ${post.description}`);
      });

      it("contains no em dash", () => {
        for (const text of allStrings(post)) assert.ok(!text.includes("—"), text);
      });

      it("has unique h2 ids", () => {
        const ids = post.blocks.flatMap((block) => (block.type === "h2" ? [block.id] : []));
        assert.ok(ids.length > 0);
        assert.equal(new Set(ids).size, ids.length, ids.join(", "));
      });

      it("links only to known internal pages", () => {
        for (const href of internalLinks(post)) {
          const blogSlug = href.startsWith("/blog/") ? href.slice("/blog/".length) : null;
          assert.ok(ALLOWED_PATHS.has(href) || (blogSlug !== null && slugs.has(blogSlug)), href);
        }
      });

      it("uses existing showcase pairs", () => {
        const pairs = [post.heroPair, ...post.blocks.flatMap((block) => (block.type === "beforeAfter" ? [block.pair] : []))];
        for (const pair of pairs) assert.ok(SHOWCASE_IDS.has(pair), pair);
      });

      it("relates only to existing, other posts", () => {
        for (const slug of post.related ?? []) {
          assert.ok(slugs.has(slug), slug);
          assert.notEqual(slug, post.slug);
        }
      });
    });
  }
});
