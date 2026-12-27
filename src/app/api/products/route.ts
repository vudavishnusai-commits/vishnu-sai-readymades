import { NextRequest, NextResponse } from "next/server";
import { getFilterFacets, listProducts } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const minRaw = sp.get("minPrice");
    const maxRaw = sp.get("maxPrice");
    const limitRaw = sp.get("limit");

    const products = await listProducts({
      q: sp.get("q") || undefined,
      category: sp.get("category") || undefined,
      minPrice: minRaw !== null && minRaw !== "" ? Number(minRaw) : undefined,
      maxPrice: maxRaw !== null && maxRaw !== "" ? Number(maxRaw) : undefined,
      size: sp.get("size") || undefined,
      color: sp.get("color") || undefined,
      fabric: sp.get("fabric") || undefined,
      stock: sp.get("stock") || undefined,
      newArrival: sp.get("newArrival") === "true" || sp.get("newArrival") === "1",
      trending: sp.get("trending") === "true" || sp.get("trending") === "1",
      bestseller: sp.get("bestseller") === "true" || sp.get("bestseller") === "1",
      discounted: sp.get("discounted") === "true" || sp.get("discounted") === "1",
      sort: sp.get("sort") || undefined,
      limit: limitRaw ? Number(limitRaw) : undefined,
    });

    const includeFacets = sp.get("facets") === "true";
    return NextResponse.json(
      {
        products,
        total: products.length,
        ...(includeFacets ? { facets: await getFilterFacets() } : {}),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}
