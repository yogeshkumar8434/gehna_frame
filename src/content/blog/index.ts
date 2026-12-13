import type { BlogPost } from "./types";

import aiJewelleryPhotosGuide from "./posts/ai-jewellery-photos-guide";
import jewelleryPhotosForInstagramWhatsapp from "./posts/jewellery-photos-for-instagram-whatsapp";
import photographGoldJewelleryWithPhone from "./posts/photograph-gold-jewellery-with-phone";

/** Every published post, newest first (ties keep this order). */
export const BLOG_POSTS: BlogPost[] = [
  aiJewelleryPhotosGuide,
  photographGoldJewelleryWithPhone,
  jewelleryPhotosForInstagramWhatsapp,
].sort((a, b) => b.published.localeCompare(a.published));

export function findBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
