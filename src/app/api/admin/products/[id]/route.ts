import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { getProductById, logAdminActivity } from "@/lib/db";
import { isSafeImageSrc } from "@/lib/security";
import { supabaseDelete, supabaseUpdate } from "@/lib/supabase-admin";

const updateSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  category_slug: z.string().min(1).optional(),
  price: z.number().positive().max(1000000).optional(),
  original_price: z.number().positive().max(1000000).nullable().optional(),
  description: z.string().max(3000).optional(),
  fabric: z.string().max(120).optional(),
  fit: z.string().max(80).optional(),
  care_info: z.string().max(400).optional(),
  sizes: z.array(z.string().min(1)).optional(),
  colors: z
    .array(z.object({ name: z.string().min(1), hex: z.string().min(4) }))
    .optional(),
  images: z
    .array(z.string().min(1).refine(isSafeImageSrc, "Image must be /images/, /uploads/, or https://"))
    .optional(),
  stock_status: z.enum(["in_stock", "low_stock", "out_of_stock"]).optional(),
  stock_count: z.number().int().min(0).max(10000).optional(),
  is_new_arrival: z.boolean().optional(),
  is_trending: z.boolean().optional(),
  is_bestseller: z.boolean().optional(),
  is_featured_offer: z.boolean().optional(),
  model_preset: z
    .enum(["blazer", "shirt", "kurta", "denim", "hoodie", "trousers"])
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const existing = await getProductById(numId);
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    await supabaseUpdate(`products?id=eq.${numId}`, {
      name: d.name ?? existing.name,
      category_slug: d.category_slug ?? existing.category_slug,
      price: d.price ?? existing.price,
      original_price: d.original_price !== undefined ? d.original_price : existing.original_price,
      description: d.description ?? existing.description,
      fabric: d.fabric ?? existing.fabric,
      fit: d.fit ?? existing.fit,
      care_info: d.care_info ?? existing.care_info,
      sizes: d.sizes ?? existing.sizes,
      colors: d.colors ?? existing.colors,
      images: d.images ?? existing.images,
      stock_status: d.stock_status ?? existing.stock_status,
      stock_count: d.stock_count ?? existing.stock_count,
      is_new_arrival: d.is_new_arrival ?? existing.is_new_arrival,
      is_trending: d.is_trending ?? existing.is_trending,
      is_bestseller: d.is_bestseller ?? existing.is_bestseller,
      is_featured_offer: d.is_featured_offer ?? existing.is_featured_offer,
      model_preset: d.model_preset ?? existing.model_preset,
      updated_at: new Date().toISOString(),
    });

    await logAdminActivity(
      guard.admin.name,
      "product_update",
      `Updated product: ${d.name ?? existing.name}`
    );
    return NextResponse.json({ ok: true, product: await getProductById(numId) });
  } catch (err) {
    console.error("PATCH /api/admin/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Permanent product deletion restricted strictly to owner role
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const deleted = await supabaseDelete<{ id: number; name?: string }>(
    `products?id=eq.${numId}`
  );
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  await logAdminActivity(
    guard.admin.name,
    "product_delete",
    `Deleted product: ${deleted[0].name || `#${numId}`}`
  );
  return NextResponse.json({ ok: true });
}
