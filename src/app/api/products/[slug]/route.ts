import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug, listProducts } from "@/lib/db";
import { supabaseUpdate } from "@/lib/supabase-admin";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (req.nextUrl.searchParams.get("trackView") !== "false") {
      void supabaseUpdate(`products?id=eq.${product.id}`, {
        views_count: (product.views_count || 0) + 1,
      }).catch(() => {});
    }

    const similar = (await listProducts({ category: product.category_slug, limit: 8 }))
      .filter((p) => p.id !== product.id)
      .slice(0, 4);

    return NextResponse.json({ product, similar });
  } catch (err) {
    console.error("GET /api/products/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}
