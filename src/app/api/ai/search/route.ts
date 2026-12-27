import { NextRequest, NextResponse } from "next/server";
import { semanticSearchProducts } from "@/lib/ai-engine";
import { logSearchQuery } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/security";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateLimit(`ai-search:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: "Too many searches. Please pause briefly." }, { status: 429 });
  }
  const q = (req.nextUrl.searchParams.get("q") || "").slice(0, 160);
  const device = (req.nextUrl.searchParams.get("device") || "desktop").slice(0, 16);
  if (!q.trim()) {
    return NextResponse.json({ intent: null, products: [], alternatives: [] });
  }

  const result = await semanticSearchProducts(q, 16);
  void logSearchQuery(q, result.products.length, "smart_search", device);
  return NextResponse.json(result);
}
