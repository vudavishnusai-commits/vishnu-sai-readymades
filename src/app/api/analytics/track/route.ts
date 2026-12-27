import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/security";
import { supabaseInsertOne } from "@/lib/supabase-admin";

const schema = z.object({
  event_type: z.enum(["page_view", "product_view", "category_view", "ai_open", "compare_open"]),
  product_id: z.number().int().positive().nullable().optional(),
  category_slug: z.string().max(80).nullable().optional(),
  device_type: z.enum(["mobile", "tablet", "desktop"]).optional().default("desktop"),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateLimit(`analytics:${ip}`, 40, 60_000).allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
    const d = parsed.data;
    await supabaseInsertOne("analytics_events", {
      event_type: d.event_type,
      product_id: d.product_id ?? null,
      category_slug: d.category_slug ?? null,
      device_type: d.device_type,
      meta_json: d.meta ?? null,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
