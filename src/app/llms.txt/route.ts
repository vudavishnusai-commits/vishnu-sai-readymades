import { NextResponse } from "next/server";
import { getStoreSettings, listCategories, listProducts } from "@/lib/db";
import { POLICY_NAV_ITEMS } from "@/lib/policies";

export const dynamic = "force-dynamic";

/**
 * Dynamic llms.txt guide for AI assistants and agentic browsing tools.
 * Contains strictly verified live catalog, store contact, and policy links — zero invented data.
 */
export async function GET() {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusai-readymades.vercel.app"
  ).replace(/\/+$/, "");

  const [settings, categories, products] = await Promise.all([
    getStoreSettings(),
    listCategories(),
    listProducts(),
  ]);

  const address = [settings.address_line1, settings.address_line2, settings.city, settings.state, "523280", settings.country]
    .filter((v) => v && !v.startsWith("["))
    .join(", ");

  const lines: string[] = [
    `# ${settings.store_name}`,
    "",
    `> ${settings.tagline} Retail clothing showroom in ${settings.city}, ${settings.state}, ${settings.country}. Online product catalogue with WhatsApp enquiries and in-store trials. No online payment checkout or home delivery is currently offered.`,
    "",
    "## Store Information",
    `- Address: ${address}`,
    `- Opening Hours: ${settings.opening_hours}`,
    `- Phone: ${settings.phone_display}`,
    `- WhatsApp: https://wa.me/${(settings.whatsapp_raw || "919010557627").replace(/\D/g, "")}`,
    `- Email: ${settings.email}`,
    ...(settings.maps_directions_url ? [`- Google Maps Directions: ${settings.maps_directions_url}`] : []),
    `- Store Page: ${baseUrl}/store`,
    `- Collections Search: ${baseUrl}/collections?q={search_term}`,
    "",
    "## Categories",
    ...categories.map(
      (c) => `- [${c.name}](${baseUrl}/collections?category=${c.slug}) (${c.product_count ?? 0} styles)`
    ),
    "",
    "## Products (Prices in INR)",
    ...products.map((p) => {
      const stock =
        p.stock_status === "out_of_stock"
          ? "Out of stock"
          : p.stock_status === "low_stock"
          ? `Low stock (${p.stock_count})`
          : "In stock";
      const sizes = p.sizes.join("/");
      const colours = p.colors.map((c) => c.name).join(", ");
      const orig = p.original_price && p.original_price > p.price ? ` (MRP ₹${p.original_price})` : "";
      return `- [${p.name}](${baseUrl}/products/${p.slug}): ₹${p.price}${orig} | Category: ${p.category_name || p.category_slug} | Sizes: ${sizes} | Colours: ${colours} | ${stock}`;
    }),
    "",
    "## Legal & Customer Policies",
    ...POLICY_NAV_ITEMS.map((item) => `- [${item.title}](${baseUrl}${item.href})`),
    "",
    "## Search & Sitemap",
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    `- Robots: ${baseUrl}/robots.txt`,
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
