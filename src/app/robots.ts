import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private, signed-in or transactional pages.
      disallow: ["/api/", "/admin", "/account", "/billing", "/create", "/dashboard", "/invoices", "/photos", "/reset-password", "/verify-email"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
