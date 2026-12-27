import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { listCategories, logAdminActivity } from "@/lib/db";
import { isSafeImageSrc } from "@/lib/security";
import {
  supabaseDelete,
  supabaseInsertOne,
  supabaseRest,
  supabaseUpdate,
} from "@/lib/supabase-admin";
import { slugify } from "@/lib/utils";

const createSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().optional(),
  description: z.string().max(300).optional().default(""),
  image_url: z
    .string()
    .min(1)
    .refine(isSafeImageSrc, "Image must be /images/, /uploads/, or https://")
    .default("/images/mens-shirts.jpg"),
  display_order: z.number().int().optional().default(99),
  is_featured: z.boolean().optional().default(true),
  badge: z.string().max(30).nullable().optional(),
});

const patchSchema = createSchema.partial().extend({
  id: z.number().int().positive(),
});

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ categories: await listCategories() });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  try {
    const parsed = createSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category data" }, { status: 400 });
    }
    const d = parsed.data;
    let slug = slugify(d.slug || d.name) || `category-${Date.now()}`;
    const existing = await supabaseRest<Array<{ id: number }>>(
      `categories?select=id&slug=eq.${encodeURIComponent(slug)}&limit=1`
    );
    if (existing.length > 0) slug = `${slug}-${Date.now().toString().slice(-3)}`;

    const inserted = await supabaseInsertOne<{ id: number }>("categories", {
      slug,
      name: d.name,
      description: d.description,
      image_url: d.image_url,
      display_order: d.display_order,
      is_featured: d.is_featured,
      badge: d.badge ?? null,
    });

    await logAdminActivity(guard.admin.name, "category_create", `Created category: ${d.name}`);
    return NextResponse.json(
      { ok: true, id: Number(inserted.id), categories: await listCategories() },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/categories error:", err);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  try {
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }
    const d = parsed.data;
    const rows = await supabaseRest<Array<Record<string, unknown>>>(
      `categories?select=*&id=eq.${d.id}&limit=1`
    );
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    await supabaseUpdate(`categories?id=eq.${d.id}`, {
      name: d.name ?? String(existing.name),
      description: d.description ?? String(existing.description || ""),
      image_url: d.image_url ?? String(existing.image_url),
      display_order: d.display_order ?? Number(existing.display_order || 0),
      is_featured: d.is_featured ?? Boolean(existing.is_featured),
      badge: d.badge !== undefined ? d.badge : (existing.badge as string | null),
    });

    await logAdminActivity(guard.admin.name, "category_update", `Updated category #${d.id}`);
    return NextResponse.json({ ok: true, categories: await listCategories() });
  } catch (err) {
    console.error("PATCH /api/admin/categories error:", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  // Destructive category deletion restricted strictly to owner role
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid category id" }, { status: 400 });
  }
  const deleted = await supabaseDelete<{ id: number }>(`categories?id=eq.${id}`);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }
  await logAdminActivity(guard.admin.name, "category_delete", `Deleted category #${id}`);
  return NextResponse.json({ ok: true, categories: await listCategories() });
}
