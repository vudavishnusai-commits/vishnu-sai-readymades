import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusaireadymades.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Utility routes excluded from crawl budget; private routes are strictly server-enforced
        disallow: ["/api/", "/account", "/login", "/register", "/wishlist", "/enquiry-bag", "/compare"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
