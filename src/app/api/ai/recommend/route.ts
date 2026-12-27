import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listProducts } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/security";
import type { Product } from "@/lib/types";

const schema = z.object({
  viewedIds: z.array(z.number().int().positive()).optional().default([]),
  wishlistIds: z.array(z.number().int().positive()).optional().default([]),
  bagIds: z.array(z.number().int().positive()).optional().default([]),
  preferredCategories: z.array(z.string()).optional().default([]),
  preferredColors: z.array(z.string()).optional().default([]),
  maxBudget: z.number().positive().optional(),
  enabled: z.boolean().optional().default(true),
});

function pickComplementCategories(cats: Set<string>): string[] {
  const out = new Set<string>();
  if (cats.has("mens-shirts") || cats.has("t-shirts") || cats.has("hoodies")) {
    out.add("jeans");
    out.add("trousers");
    out.add("cargo-pants");
    out.add("jackets");
  }
  if (cats.has("jeans") || cats.has("trousers") || cats.has("cargo-pants")) {
    out.add("mens-shirts");
    out.add("t-shirts");
    out.add("jackets");
  }
  if (cats.has("traditional-wear")) {
    out.add("kids-wear");
    out.add("mens-shirts");
    out.add("jackets");
  }
  if (out.size === 0) {
    out.add("jackets");
    out.add("jeans");
    out.add("mens-shirts");
  }
  return Array.from(out);
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateLimit(`ai-recommend:${ip}`, 24, 60_000).allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  try {
    const parsed = schema.safeParse(await req.json());
    const d = parsed.success
      ? parsed.data
      : {
          viewedIds: [],
          wishlistIds: [],
          bagIds: [],
          preferredCategories: [],
          preferredColors: [],
          maxBudget: undefined,
          enabled: true,
        };

    const all = await listProducts();
    const excludeSet = new Set([...d.wishlistIds, ...d.bagIds]);

    if (!d.enabled) {
      const trending = [...all]
        .sort((a, b) => Number(b.is_trending) - Number(a.is_trending) || b.inquiry_count - a.inquiry_count)
        .slice(0, 4);
      return NextResponse.json({
        personalized: false,
        recommended: trending,
        completeYourLook: all.filter((p) => p.is_bestseller).slice(0, 4),
        frequentlyEnquired: [...all].sort((a, b) => b.inquiry_count - a.inquiry_count).slice(0, 4),
      });
    }

    const catPref = new Set(d.preferredCategories);
    for (const p of all) {
      if (d.viewedIds.includes(p.id) || d.wishlistIds.includes(p.id) || d.bagIds.includes(p.id)) {
        catPref.add(p.category_slug);
      }
    }

    const scoreProduct = (p: Product): number => {
      let s = 0;
      if (catPref.has(p.category_slug)) s += 20;
      for (const col of d.preferredColors) {
        if (p.colors.some((c) => c.name.toLowerCase().includes(col.toLowerCase()))) s += 14;
      }
      if (d.maxBudget && p.price <= d.maxBudget) s += 10;
      if (p.is_trending) s += 6;
      if (p.is_new_arrival) s += 4;
      if (p.stock_status === "in_stock") s += 5;
      s += Math.min(8, Math.round(p.inquiry_count / 10));
      return s;
    };

    const recommended = all
      .filter((p) => !excludeSet.has(p.id) && p.stock_status !== "out_of_stock")
      .sort((a, b) => scoreProduct(b) - scoreProduct(a))
      .slice(0, 4);

    const complementCats = pickComplementCategories(catPref);
    const completeYourLook = all
      .filter(
        (p) =>
          complementCats.includes(p.category_slug) &&
          !recommended.some((r) => r.id === p.id) &&
          p.stock_status !== "out_of_stock"
      )
      .sort((a, b) => b.inquiry_count - a.inquiry_count)
      .slice(0, 4);

    const frequentlyEnquired = [...all]
      .sort((a, b) => b.inquiry_count - a.inquiry_count)
      .slice(0, 4);

    return NextResponse.json({
      personalized: true,
      recommended,
      completeYourLook: completeYourLook.length ? completeYourLook : recommended.slice(0, 4),
      frequentlyEnquired,
    });
  } catch (err) {
    console.error("POST /api/ai/recommend error:", err);
    return NextResponse.json({ error: "Failed to load recommendations" }, { status: 500 });
  }
}
