import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { getClientIp, rateLimit } from "@/lib/security";
import { getAuthenticatedMember } from "@/lib/supabase-auth";
import { supabaseDelete, supabaseInsertOne } from "@/lib/supabase-admin";

const schema = z.object({
  product_id: z.number().int().positive(),
  product_name: z.string().min(1).max(160),
  alert_type: z.enum(["back_in_stock", "price_drop"]),
  contact_hint: z.string().max(120).optional().default(""),
  consent_given: z.literal(true),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`wishlist-alert:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many alert requests. Please wait." }, { status: 429 });
  }

  try {
    const { member } = await getAuthenticatedMember();
    if (!member) {
      return NextResponse.json(
        { error: "Please sign in to save back-in-stock or price-drop alerts." },
        { status: 401 }
      );
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Explicit consent is required to register an alert." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const inserted = await supabaseInsertOne<{ id: number }>("wishlist_alerts", {
      user_id: member.id,
      product_id: d.product_id,
      product_name: d.product_name,
      alert_type: d.alert_type,
      contact_hint: d.contact_hint || null,
      consent_given: true,
    });
    return NextResponse.json({ ok: true, id: Number(inserted.id) });
  } catch (err) {
    console.error("POST /api/wishlist-alerts error:", err);
    return NextResponse.json({ error: "Failed to register alert" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  // Deleting persisted customer alert records restricted strictly to owner role
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid alert id" }, { status: 400 });
  }
  const deleted = await supabaseDelete<{ id: number }>(`wishlist_alerts?id=eq.${id}`);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
