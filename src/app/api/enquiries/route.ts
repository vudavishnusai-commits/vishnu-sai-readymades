import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProductById } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/security";
import { supabaseInsertOne, supabaseUpdate } from "@/lib/supabase-admin";

const enquirySchema = z.object({
  product_id: z.number().int().positive().nullable().optional(),
  product_name: z.string().min(1).max(200),
  enquiry_type: z.enum([
    "whatsapp_product",
    "whatsapp_bag",
    "whatsapp_wishlist",
    "phone_call",
    "store_visit",
  ]),
  selected_size: z.string().max(40).nullable().optional(),
  selected_color: z.string().max(60).nullable().optional(),
  quantity: z.number().int().min(1).max(99).optional().default(1),
  estimated_total: z.number().min(0).max(10000000).optional().default(0),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        name: z.string(),
        size: z.string().optional(),
        color: z.string().optional(),
        quantity: z.number().int().min(1),
        price: z.number().min(0),
      })
    )
    .optional(),
  customer_note: z.string().max(500).nullable().optional(),
});

async function bumpInquiryCount(productId: number) {
  try {
    const prod = await getProductById(productId);
    if (prod) {
      await supabaseUpdate(`products?id=eq.${productId}`, {
        inquiry_count: (prod.inquiry_count || 0) + 1,
      });
    }
  } catch {
    // Non-fatal counter bump
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`enquiries:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many enquiries. Please wait a moment." }, { status: 429 });
  }
  try {
    const body = await req.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid enquiry payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const inserted = await supabaseInsertOne<{ id: number }>("enquiries", {
      product_id: data.product_id ?? null,
      product_name: data.product_name,
      enquiry_type: data.enquiry_type,
      selected_size: data.selected_size ?? null,
      selected_color: data.selected_color ?? null,
      quantity: data.quantity,
      estimated_total: data.estimated_total,
      items_json: data.items ?? null,
      customer_note: data.customer_note ?? null,
    });

    const idsToBump = new Set<number>();
    if (data.product_id) idsToBump.add(data.product_id);
    if (data.items && data.items.length > 0) {
      for (const item of data.items) idsToBump.add(item.productId);
    }
    if (idsToBump.size > 0) {
      void Promise.all(Array.from(idsToBump).map(bumpInquiryCount));
    }

    return NextResponse.json({
      ok: true,
      id: Number(inserted.id),
    });
  } catch (err) {
    console.error("POST /api/enquiries error:", err);
    return NextResponse.json({ error: "Failed to log enquiry" }, { status: 500 });
  }
}
