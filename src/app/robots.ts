import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusai-readymades.vercel.app"
  ).replace(/\/+$/, "");
  const disallow = [
    "/api/",
    "/admin",
    "/account",
    "/wishlist",
    "/enquiry-bag",
    "/compare",
  ];

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      // Explicitly allow modern search & AI / agentic browsing crawlers on public catalog pages
      { userAgent: "OAI-SearchBot", allow: ["/", "/llms.txt"], disallow },
      { userAgent: "GPTBot", allow: ["/", "/llms.txt"], disallow },
      { userAgent: "PerplexityBot", allow: ["/", "/llms.txt"], disallow },
      { userAgent: "ClaudeBot", allow: ["/", "/llms.txt"], disallow },
      { userAgent: "Google-Extended", allow: ["/", "/llms.txt"], disallow },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
