import type { MetadataRoute } from "next";
import { listCategories, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusai-readymades.vercel.app"
  ).replace(/\/+$/, "");
  const now = new Date();

  // Only indexable public pages (utility noindex routes like /wishlist, /enquiry-bag, /compare excluded)
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/collections`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/ai-studio`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/store`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/llms.txt`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${baseUrl}/terms-and-conditions`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/privacy-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/return-exchange-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/refund-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/shipping-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/cancellation-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/cookie-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.35 },
    { url: `${baseUrl}/grievance-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  const [catList, prodList] = await Promise.all([listCategories(), listProducts()]);

  const categories = catList.map((cat) => ({
    url: `${baseUrl}/collections?category=${cat.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  const products = prodList.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: p.updated_at ? new Date(p.updated_at) : now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...categories, ...products];
}
