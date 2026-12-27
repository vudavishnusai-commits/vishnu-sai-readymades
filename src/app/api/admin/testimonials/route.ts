import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { listTestimonials } from "@/lib/db";
import { supabaseDelete, supabaseInsertOne } from "@/lib/supabase-admin";

const createSchema = z.object({
  author: z.string().min(2).max(100),
  location: z.string().max(80).optional().default("Ongole"),
  rating: z.number().int().min(1).max(5).optional().default(5),
  quote: z.string().min(6).max(600),
  is_active: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ testimonials: await listTestimonials(false) });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid testimonial" }, { status: 400 });
  const d = parsed.data;
  const inserted = await supabaseInsertOne<{ id: number }>("testimonials", {
    author: d.author,
    location: d.location,
    rating: d.rating,
    quote: d.quote,
    is_active: d.is_active,
  });
  return NextResponse.json(
    { ok: true, id: Number(inserted.id), testimonials: await listTestimonials(false) },
    { status: 201 }
  );
}

export async function DELETE(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const deleted = await supabaseDelete<{ id: number }>(`testimonials?id=eq.${id}`);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, testimonials: await listTestimonials(false) });
}
