import type { MetadataRoute } from "next";
import { listCategories, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusaireadymades.com";
  const now = new Date();

  // Only indexable public pages (utility noindex routes like /wishlist, /enquiry-bag, /compare excluded)
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/collections`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/ai-studio`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/store`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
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
