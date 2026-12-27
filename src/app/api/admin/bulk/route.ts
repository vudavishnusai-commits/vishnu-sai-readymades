import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { logAdminActivity } from "@/lib/db";
import { supabaseRest, supabaseUpdate } from "@/lib/supabase-admin";

const bulkSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("stock"),
    productIds: z.array(z.number().int().positive()).min(1).max(200),
    stock_status: z.enum(["in_stock", "low_stock", "out_of_stock"]),
    stock_count: z.number().int().min(0).max(9999).optional(),
  }),
  z.object({
    action: z.literal("price_percent"),
    productIds: z.array(z.number().int().positive()).min(1).max(200),
    percentDelta: z.number().min(-50).max(100),
  }),
]);

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  try {
    const parsed = bulkSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bulk update payload." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    if (parsed.data.action === "stock") {
      const { productIds, stock_status, stock_count } = parsed.data;
      const patch: Record<string, unknown> = { stock_status, updated_at: now };
      if (typeof stock_count === "number") patch.stock_count = stock_count;

      const updatedRows = await supabaseUpdate<{ id: number }>(
        `products?id=in.(${productIds.join(",")})`,
        patch
      );
      const updated = updatedRows.length;

      await logAdminActivity(
        guard.admin.name,
        "bulk_stock_update",
        `Updated stock status to ${stock_status} for ${updated} products`
      );

      return NextResponse.json({ ok: true, updated });
    }

    // price_percent
    const { productIds, percentDelta } = parsed.data;
    const multiplier = 1 + percentDelta / 100;
    const rows = await supabaseRest<Array<{ id: number; price: number }>>(
      `products?select=id,price&id=in.(${productIds.join(",")})`
    );

    let updated = 0;
    for (const row of rows) {
      const nextPrice = Math.max(1, Math.round(Number(row.price) * multiplier));
      const res = await supabaseUpdate(`products?id=eq.${row.id}`, {
        price: nextPrice,
        updated_at: now,
      });
      if (res.length > 0) updated += 1;
    }

    await logAdminActivity(
      guard.admin.name,
      "bulk_price_update",
      `Adjusted prices by ${percentDelta > 0 ? "+" : ""}${percentDelta}% for ${updated} products`
    );

    return NextResponse.json({ ok: true, updated });
  } catch (err) {
    console.error("POST /api/admin/bulk error:", err);
    return NextResponse.json({ error: "Bulk update failed." }, { status: 500 });
  }
}
