import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { listProducts, logAdminActivity } from "@/lib/db";
import { isSafeImageSrc } from "@/lib/security";
import { supabaseInsertOne, supabaseRest } from "@/lib/supabase-admin";
import { slugify } from "@/lib/utils";

const productSchema = z.object({
  name: z.string().min(2).max(160),
  slug: z.string().optional(),
  category_slug: z.string().min(1),
  price: z.number().positive().max(1000000),
  original_price: z.number().positive().max(1000000).nullable().optional(),
  description: z.string().max(3000).optional().default(""),
  fabric: z.string().max(120).optional().default("Cotton Blend"),
  fit: z.string().max(80).optional().default("Tailored Fit"),
  care_info: z.string().max(400).optional().default("Gentle wash or dry clean."),
  sizes: z.array(z.string().min(1)).min(1),
  colors: z
    .array(
      z.object({
        name: z.string().min(1),
        hex: z.string().min(4),
      })
    )
    .min(1),
  images: z
    .array(z.string().min(1).refine(isSafeImageSrc, "Image must be /images/, /uploads/, or https://"))
    .min(1),
  stock_status: z.enum(["in_stock", "low_stock", "out_of_stock"]).default("in_stock"),
  stock_count: z.number().int().min(0).max(10000).default(10),
  is_new_arrival: z.boolean().optional().default(false),
  is_trending: z.boolean().optional().default(false),
  is_bestseller: z.boolean().optional().default(false),
  is_featured_offer: z.boolean().optional().default(false),
  model_preset: z
    .enum(["blazer", "shirt", "kurta", "denim", "hoodie", "trousers"])
    .optional()
    .default("shirt"),
});

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ products: await listProducts() });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let slug = slugify(d.slug || d.name) || `product-${Date.now()}`;
    const existing = await supabaseRest<Array<{ id: number }>>(
      `products?select=id&slug=eq.${encodeURIComponent(slug)}&limit=1`
    );
    if (existing.length > 0) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const now = new Date().toISOString();
    const inserted = await supabaseInsertOne<Record<string, unknown>>("products", {
      slug,
      name: d.name,
      category_slug: d.category_slug,
      price: d.price,
      original_price: d.original_price ?? null,
      description: d.description,
      fabric: d.fabric,
      fit: d.fit,
      care_info: d.care_info,
      sizes: d.sizes,
      colors: d.colors,
      images: d.images,
      stock_status: d.stock_status,
      stock_count: d.stock_count,
      is_new_arrival: d.is_new_arrival,
      is_trending: d.is_trending,
      is_bestseller: d.is_bestseller,
      is_featured_offer: d.is_featured_offer,
      model_preset: d.model_preset,
      inquiry_count: 0,
      wishlist_count: 0,
      views_count: 0,
      created_at: now,
      updated_at: now,
    });

    await logAdminActivity(guard.admin.name, "product_create", `Added product: ${d.name}`);
    const list = await listProducts();
    const created = list.find((p) => Number(p.id) === Number(inserted.id)) || null;
    return NextResponse.json({ ok: true, product: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/products error:", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
