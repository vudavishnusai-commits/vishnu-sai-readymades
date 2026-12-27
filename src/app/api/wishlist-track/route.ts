import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProductById } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/security";
import { supabaseUpdate } from "@/lib/supabase-admin";

const schema = z.object({
  product_id: z.number().int().positive(),
  delta: z.union([z.literal(1), z.literal(-1)]),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateLimit(`wishlist-track:${ip}`, 30, 60_000).allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const prod = await getProductById(parsed.data.product_id);
    if (prod) {
      const nextCount = Math.max(0, (prod.wishlist_count || 0) + parsed.data.delta);
      await supabaseUpdate(`products?id=eq.${parsed.data.product_id}`, {
        wishlist_count: nextCount,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/wishlist-track error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
