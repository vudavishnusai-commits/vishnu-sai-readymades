import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { getProductById, listProducts, logAdminActivity } from "@/lib/db";
import { supabaseInsertOne, supabaseRest, supabaseUpdate } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const adjustSchema = z.object({
  product_id: z.number().int().positive(),
  new_stock: z.number().int().min(0).max(99999),
  reason: z.string().trim().min(2).max(200),
});

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const [products, adjustmentsResult] = await Promise.all([
      listProducts(),
      supabaseRest<Array<Record<string, unknown>>>(
        "inventory_adjustments?select=*&order=created_at.desc&limit=50"
      )
        .then((rows) => ({ rows, ready: true }))
        .catch(() => ({ rows: [] as Array<Record<string, unknown>>, ready: false })),
    ]);

    const byCategory = new Map<string, { category: string; items: number; stock: number; low: number; out: number }>();
    const bySize = new Map<string, number>();
    const byColor = new Map<string, { name: string; hex: string; products: number; stock: number }>();

    for (const p of products) {
      const cat = byCategory.get(p.category_slug) || {
        category: p.category_name || p.category_slug,
        items: 0,
        stock: 0,
        low: 0,
        out: 0,
      };
      cat.items += 1;
      cat.stock += p.stock_count;
      if (p.stock_status === "low_stock") cat.low += 1;
      if (p.stock_status === "out_of_stock") cat.out += 1;
      byCategory.set(p.category_slug, cat);

      for (const s of p.sizes) {
        bySize.set(s, (bySize.get(s) || 0) + 1);
      }
      for (const c of p.colors) {
        const key = c.name.toLowerCase();
        const curr = byColor.get(key) || { name: c.name, hex: c.hex, products: 0, stock: 0 };
        curr.products += 1;
        curr.stock += p.stock_count;
        byColor.set(key, curr);
      }
    }

    return NextResponse.json({
      summary: {
        totalProducts: products.length,
        totalUnits: products.reduce((s, p) => s + p.stock_count, 0),
        inStock: products.filter((p) => p.stock_status === "in_stock").length,
        lowStock: products.filter((p) => p.stock_status === "low_stock").length,
        outOfStock: products.filter((p) => p.stock_status === "out_of_stock").length,
      },
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        category_slug: p.category_slug,
        category_name: p.category_name || p.category_slug,
        stock_status: p.stock_status,
        stock_count: p.stock_count,
        sizes: p.sizes,
        colors: p.colors,
        price: p.price,
      })),
      byCategory: Array.from(byCategory.values()).sort((a, b) => b.stock - a.stock),
      bySize: Array.from(bySize.entries())
        .map(([size, productsCount]) => ({ size, products: productsCount }))
        .sort((a, b) => b.products - a.products),
      byColor: Array.from(byColor.values()).sort((a, b) => b.products - a.products),
      adjustments: adjustmentsResult.rows,
      historyReady: adjustmentsResult.ready,
    });
  } catch (err) {
    console.error("GET /api/admin/inventory error:", err);
    return NextResponse.json({ error: "Failed to load inventory." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const parsed = adjustSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid stock adjustment." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const product = await getProductById(d.product_id);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const nextStatus =
      d.new_stock === 0 ? "out_of_stock" : d.new_stock <= 7 ? "low_stock" : "in_stock";
    await supabaseUpdate(`products?id=eq.${d.product_id}`, {
      stock_count: d.new_stock,
      stock_status: nextStatus,
      updated_at: new Date().toISOString(),
    });

    // Best-effort history insert (works smoothly even before 007 migration runs)
    await supabaseInsertOne("inventory_adjustments", {
      product_id: d.product_id,
      product_name: product.name,
      previous_stock: product.stock_count,
      new_stock: d.new_stock,
      delta: d.new_stock - product.stock_count,
      reason: d.reason,
      actor_name: guard.admin.name,
      created_at: new Date().toISOString(),
    }).catch(() => {});

    await logAdminActivity(
      guard.admin.name,
      "stock_adjustment",
      `${product.name}: ${product.stock_count} → ${d.new_stock} (${d.reason})`
    );

    return NextResponse.json({
      ok: true,
      product_id: d.product_id,
      stock_count: d.new_stock,
      stock_status: nextStatus,
    });
  } catch (err) {
    console.error("POST /api/admin/inventory error:", err);
    return NextResponse.json({ error: "Failed to adjust stock." }, { status: 500 });
  }
}
