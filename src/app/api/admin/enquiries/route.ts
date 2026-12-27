import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { logAdminActivity } from "@/lib/db";
import { supabaseDelete, supabaseRest, supabaseUpdate } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["new", "contacted", "interested", "completed", "closed"]).optional(),
  admin_notes: z.string().max(1000).optional(),
  customer_name: z.string().max(120).nullable().optional(),
  customer_phone: z.string().max(40).nullable().optional(),
});

function isMissingColumnError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("42703") || msg.includes("does not exist") || msg.includes("status") || msg.includes("admin_notes");
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().toLowerCase();
  const statusFilter = (sp.get("status") || "all").toLowerCase();
  const page = Math.max(1, Number(sp.get("page") || 1));
  const pageSize = Math.min(100, Math.max(5, Number(sp.get("pageSize") || 25)));

  try {
    let extended = true;
    let rows: Array<Record<string, unknown>> = [];
    try {
      rows = await supabaseRest<Array<Record<string, unknown>>>(
        "enquiries?select=id,user_id,product_id,product_name,enquiry_type,selected_size,selected_color,quantity,estimated_total,items_json,customer_note,customer_name,customer_phone,status,admin_notes,created_at,updated_at&order=created_at.desc&limit=500"
      );
    } catch (err) {
      if (!isMissingColumnError(err)) throw err;
      extended = false;
      rows = await supabaseRest<Array<Record<string, unknown>>>(
        "enquiries?select=id,user_id,product_id,product_name,enquiry_type,selected_size,selected_color,quantity,estimated_total,items_json,customer_note,created_at&order=created_at.desc&limit=500"
      );
    }

    let items = rows.map((r) => ({
      id: Number(r.id),
      product_id: r.product_id ? Number(r.product_id) : null,
      product_name: String(r.product_name || ""),
      enquiry_type: String(r.enquiry_type || "whatsapp_product"),
      selected_size: r.selected_size ? String(r.selected_size) : null,
      selected_color: r.selected_color ? String(r.selected_color) : null,
      quantity: Number(r.quantity || 1),
      estimated_total: Number(r.estimated_total || 0),
      customer_note: r.customer_note ? String(r.customer_note) : null,
      customer_name: r.customer_name ? String(r.customer_name) : null,
      customer_phone: r.customer_phone ? String(r.customer_phone) : null,
      status: String(r.status || "new"),
      admin_notes: String(r.admin_notes || ""),
      created_at: String(r.created_at || ""),
      updated_at: r.updated_at ? String(r.updated_at) : null,
    }));

    if (statusFilter !== "all") {
      items = items.filter((e) => e.status === statusFilter);
    }
    if (q) {
      items = items.filter((e) =>
        `${e.product_name} ${e.customer_name || ""} ${e.customer_phone || ""} ${e.customer_note || ""} ${e.admin_notes} ${e.selected_color || ""} ${e.selected_size || ""}`
          .toLowerCase()
          .includes(q)
      );
    }

    const total = items.length;
    const paged = items.slice((page - 1) * pageSize, page * pageSize);

    return NextResponse.json({
      enquiries: paged,
      total,
      page,
      pageSize,
      extendedReady: extended,
    });
  } catch (err) {
    console.error("GET /api/admin/enquiries error:", err);
    return NextResponse.json({ error: "Failed to load enquiries." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry update." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (d.status !== undefined) patch.status = d.status;
    if (d.admin_notes !== undefined) patch.admin_notes = d.admin_notes;
    if (d.customer_name !== undefined) patch.customer_name = d.customer_name;
    if (d.customer_phone !== undefined) patch.customer_phone = d.customer_phone;

    const updated = await supabaseUpdate<Record<string, unknown>>(
      `enquiries?id=eq.${d.id}`,
      patch
    );
    if (updated.length === 0) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    await logAdminActivity(
      guard.admin.name,
      "enquiry_update",
      `Updated enquiry #${d.id}${d.status ? ` → ${d.status}` : ""}`
    );
    return NextResponse.json({ ok: true, enquiry: updated[0] });
  } catch (err) {
    if (isMissingColumnError(err)) {
      return NextResponse.json(
        {
          error:
            "Run supabase/migrations/007_advanced_admin.sql in Supabase SQL Editor to enable enquiry statuses and admin notes.",
          migrationRequired: true,
        },
        { status: 503 }
      );
    }
    console.error("PATCH /api/admin/enquiries error:", err);
    return NextResponse.json({ error: "Failed to update enquiry." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid enquiry ID." }, { status: 400 });
  }
  const deleted = await supabaseDelete<{ id: number }>(`enquiries?id=eq.${id}`);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }
  await logAdminActivity(guard.admin.name, "enquiry_delete", `Deleted enquiry #${id}`);
  return NextResponse.json({ ok: true });
}
