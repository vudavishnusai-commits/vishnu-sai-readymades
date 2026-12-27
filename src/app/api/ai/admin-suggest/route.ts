import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { listProducts, logAiUsage } from "@/lib/db";

const schema = z.object({
  hintName: z.string().max(120).optional().default(""),
  categorySlug: z.string().optional().default("mens-shirts"),
  colorName: z.string().optional().default("Obsidian Black"),
  imageFilename: z.string().optional().default(""),
});

/**
 * Admin-only AI Product Draft Generator.
 * Never invents prices, stock counts, or unverified fabric details.
 * Requires explicit admin review and approval before publishing.
 */
export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  const start = Date.now();
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

    const { hintName, categorySlug, colorName, imageFilename } = parsed.data;
    const labelMap: Record<string, string> = {
      "mens-shirts": "Tailored Dress Shirt",
      "t-shirts": "Heavyweight Luxury Tee",
      jeans: "Selvedge Tapered Jeans",
      trousers: "Pleated Formal Trousers",
      "cargo-pants": "Architectural Cargo Pants",
      hoodies: "Structured Luxury Hoodie",
      jackets: "Evening Tailored Blazer",
      "traditional-wear": "Festive Kurta Ensemble",
      "kids-wear": "Junior Festive Outfit",
      "special-offers": "Curated Wardrobe Set",
    };

    const baseStyle = labelMap[categorySlug] || "Signature Readymade Piece";
    const cleanHint = hintName.trim() || imageFilename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
    const suggestedName = cleanHint
      ? `${colorName} ${cleanHint.charAt(0).toUpperCase() + cleanHint.slice(1)}`.trim()
      : `${colorName} ${baseStyle}`;

    const related = (await listProducts({ category: categorySlug, limit: 3 })).map((p) => ({
      id: p.id,
      name: p.name,
    }));

    const suggestion = {
      name: suggestedName,
      category_slug: categorySlug,
      description: `Refined ${colorName.toLowerCase()} ${baseStyle.toLowerCase()} curated for Vishnu Sai Readymades, Ongole. Verify exact fabric composition, fitting details, price, and showroom stock count before publishing.`,
      tags: [colorName, baseStyle.split(" ").pop() || "Luxury", "Ongole Showroom", "New Season"],
      seo_title: `${suggestedName} | Vishnu Sai Readymades Ongole`,
      seo_description: `Discover the ${suggestedName} at Vishnu Sai Readymades in Ongole, Andhra Pradesh. Check sizes, colours, and enquire via WhatsApp.`,
      matching_products: related,
      safety_note: "Draft only — price, stock quantity, and exact fabric must be entered manually by the store owner before saving.",
    };

    void logAiUsage("admin_product_draft", "local-catalog-ai", suggestedName, Date.now() - start);
    return NextResponse.json({ ok: true, suggestion });
  } catch (err) {
    console.error("POST /api/ai/admin-suggest error:", err);
    return NextResponse.json({ error: "Draft generation failed" }, { status: 500 });
  }
}
