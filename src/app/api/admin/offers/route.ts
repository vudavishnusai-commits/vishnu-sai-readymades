import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { invalidatePublicCatalogCache, listOffers } from "@/lib/db";
import { isSafeImageSrc } from "@/lib/security";
import {
  supabaseDelete,
  supabaseInsertOne,
  supabaseRest,
  supabaseUpdate,
} from "@/lib/supabase-admin";

const createSchema = z.object({
  title: z.string().min(2).max(160),
  code: z.string().max(40).optional().default(""),
  description: z.string().max(500).optional().default(""),
  discount_label: z.string().max(60).optional().default("SPECIAL OFFER"),
  valid_until: z.string().max(100).optional().default("In-Store Limited Edit"),
  is_active: z.boolean().optional().default(true),
  image_url: z
    .string()
    .min(1)
    .refine(isSafeImageSrc, "Image must be /images/, /uploads/, or https://")
    .default("/images/special-offers.jpg"),
  category_slug: z.string().nullable().optional(),
});

const patchSchema = createSchema.partial().extend({ id: z.number().int().positive() });

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ offers: await listOffers(false) });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid offer data" }, { status: 400 });
  const d = parsed.data;
  const inserted = await supabaseInsertOne<{ id: number }>("offers", {
    title: d.title,
    code: d.code,
    description: d.description,
    discount_label: d.discount_label,
    valid_until: d.valid_until,
    is_active: d.is_active,
    image_url: d.image_url,
    category_slug: d.category_slug ?? null,
  });
  invalidatePublicCatalogCache();
  return NextResponse.json(
    { ok: true, id: Number(inserted.id), offers: await listOffers(false) },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid offer update" }, { status: 400 });
  const d = parsed.data;
  const rows = await supabaseRest<Array<Record<string, unknown>>>(
    `offers?select=*&id=eq.${d.id}&limit=1`
  );
  const row = rows[0];
  if (!row) return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  await supabaseUpdate(`offers?id=eq.${d.id}`, {
    title: d.title ?? String(row.title),
    code: d.code ?? String(row.code || ""),
    description: d.description ?? String(row.description || ""),
    discount_label: d.discount_label ?? String(row.discount_label || ""),
    valid_until: d.valid_until ?? String(row.valid_until || ""),
    is_active: d.is_active ?? Boolean(row.is_active),
    image_url: d.image_url ?? String(row.image_url),
    category_slug:
      d.category_slug !== undefined ? d.category_slug : (row.category_slug as string | null),
  });
  invalidatePublicCatalogCache();
  return NextResponse.json({ ok: true, offers: await listOffers(false) });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const deleted = await supabaseDelete<{ id: number }>(`offers?id=eq.${id}`);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  }
  invalidatePublicCatalogCache();
  return NextResponse.json({ ok: true, offers: await listOffers(false) });
}
