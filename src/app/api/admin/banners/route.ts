import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { invalidatePublicCatalogCache, listBanners } from "@/lib/db";
import { isSafeImageSrc, isSafeUrlOrEmpty } from "@/lib/security";
import {
  supabaseDelete,
  supabaseInsertOne,
  supabaseRest,
  supabaseUpdate,
} from "@/lib/supabase-admin";

const createSchema = z.object({
  title: z.string().min(2).max(160),
  subtitle: z.string().max(400).optional().default(""),
  eyebrow: z.string().max(80).optional().default("FEATURED EDIT"),
  cta_label: z.string().max(60).optional().default("Explore Collection"),
  cta_href: z
    .string()
    .max(240)
    .refine(isSafeUrlOrEmpty, "URL must start with / or https://")
    .optional()
    .default("/collections"),
  image_url: z
    .string()
    .min(1)
    .refine(isSafeImageSrc, "Image must be /images/, /uploads/, or https://")
    .default("/images/lookbook-banner.jpg"),
  is_active: z.boolean().optional().default(true),
  display_order: z.number().int().optional().default(1),
});

const patchSchema = createSchema.partial().extend({ id: z.number().int().positive() });

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ banners: await listBanners(false) });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid banner data" }, { status: 400 });
  const d = parsed.data;
  const inserted = await supabaseInsertOne<{ id: number }>("banners", {
    title: d.title,
    subtitle: d.subtitle,
    eyebrow: d.eyebrow,
    cta_label: d.cta_label,
    cta_href: d.cta_href,
    image_url: d.image_url,
    is_active: d.is_active,
    display_order: d.display_order,
  });
  invalidatePublicCatalogCache();
  return NextResponse.json(
    { ok: true, id: Number(inserted.id), banners: await listBanners(false) },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid banner update" }, { status: 400 });
  const d = parsed.data;
  const rows = await supabaseRest<Array<Record<string, unknown>>>(
    `banners?select=*&id=eq.${d.id}&limit=1`
  );
  const row = rows[0];
  if (!row) return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  await supabaseUpdate(`banners?id=eq.${d.id}`, {
    title: d.title ?? String(row.title),
    subtitle: d.subtitle ?? String(row.subtitle || ""),
    eyebrow: d.eyebrow ?? String(row.eyebrow || ""),
    cta_label: d.cta_label ?? String(row.cta_label || "Explore"),
    cta_href: d.cta_href ?? String(row.cta_href || "/collections"),
    image_url: d.image_url ?? String(row.image_url),
    is_active: d.is_active ?? Boolean(row.is_active),
    display_order: d.display_order ?? Number(row.display_order || 1),
  });
  invalidatePublicCatalogCache();
  return NextResponse.json({ ok: true, banners: await listBanners(false) });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const deleted = await supabaseDelete<{ id: number }>(`banners?id=eq.${id}`);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }
  invalidatePublicCatalogCache();
  return NextResponse.json({ ok: true, banners: await listBanners(false) });
}
