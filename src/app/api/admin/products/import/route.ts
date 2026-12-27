import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { invalidatePublicCatalogCache, logAdminActivity } from "@/lib/db";
import { slugify } from "@/lib/utils";
import { supabaseInsertOne } from "@/lib/supabase-admin";

const importRowSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category_slug: z.string().trim().min(1).max(80).default("mens-shirts"),
  price: z.coerce.number().positive().max(1000000),
  original_price: z.union([z.literal(""), z.null(), z.coerce.number().positive().max(1000000)]).optional(),
  stock_count: z.coerce.number().int().min(0).max(99999).default(0),
  stock_status: z.enum(["in_stock", "low_stock", "out_of_stock"]).default("in_stock"),
  fabric: z.string().max(120).optional().default(""),
  fit: z.string().max(80).optional().default("Regular Fit"),
  sizes: z.string().optional().default("S|M|L|XL"),
  colors: z.string().optional().default("Black"),
  description: z.string().max(3000).optional().default(""),
  is_new_arrival: z.union([z.boolean(), z.string()]).optional().default(false),
  is_trending: z.union([z.boolean(), z.string()]).optional().default(false),
});

const importSchema = z.object({
  rows: z.array(importRowSchema).min(1).max(100),
});

const toBool = (v: unknown) => v === true || String(v).toLowerCase() === "true" || String(v).toLowerCase() === "yes";

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  try {
    const parsed = importSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid CSV rows." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    let created = 0;
    const errors: string[] = [];

    for (let i = 0; i < parsed.data.rows.length; i += 1) {
      const r = parsed.data.rows[i];
      try {
        const slug = `${slugify(r.name)}-${Date.now().toString(36)}-${i}`;
        const sizes = r.sizes
          .split(/[|,]/)
          .map((s) => s.trim())
          .filter(Boolean);
        const colors = r.colors
          .split(/[|,]/)
          .map((c) => c.trim())
          .filter(Boolean)
          .map((name) => ({ name, hex: name.toLowerCase().includes("white") ? "#f4f1ea" : name.toLowerCase().includes("gold") ? "#d4af37" : "#111113" }));

        await supabaseInsertOne("products", {
          slug,
          name: r.name,
          category_slug: r.category_slug,
          price: r.price,
          original_price: r.original_price && Number(r.original_price) > 0 ? Number(r.original_price) : null,
          description: r.description,
          fabric: r.fabric,
          fit: r.fit,
          care_info: "",
          sizes: sizes.length > 0 ? sizes : ["M", "L", "XL"],
          colors: colors.length > 0 ? colors : [{ name: "Black", hex: "#111113" }],
          images: [`/images/${r.category_slug}.jpg`],
          stock_status: r.stock_count === 0 ? "out_of_stock" : r.stock_status,
          stock_count: r.stock_count,
          is_new_arrival: toBool(r.is_new_arrival),
          is_trending: toBool(r.is_trending),
          is_bestseller: false,
          is_featured_offer: false,
          model_preset: "shirt",
          inquiry_count: 0,
          wishlist_count: 0,
          views_count: 0,
          created_at: now,
          updated_at: now,
        });
        created += 1;
      } catch {
        errors.push(`Row ${i + 2} ("${r.name}") failed to import.`);
      }
    }

    invalidatePublicCatalogCache();
    await logAdminActivity(
      guard.admin.name,
      "csv_product_import",
      `Imported ${created} product(s) from CSV${errors.length ? ` (${errors.length} failed)` : ""}`
    );

    return NextResponse.json({ ok: true, created, errors });
  } catch (err) {
    console.error("POST /api/admin/products/import error:", err);
    return NextResponse.json({ error: "CSV import failed." }, { status: 500 });
  }
}
