import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authorization";
import { supabaseRest } from "@/lib/supabase-admin";

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const rows = await supabaseRest<Array<Record<string, unknown>>>(
      "admin_activity_logs?select=id,actor_name,action,details,created_at&order=id.desc&limit=30"
    );

    return NextResponse.json({ logs: rows });
  } catch (err) {
    console.error("GET /api/admin/activity error:", err);
    return NextResponse.json({ error: "Could not load activity history." }, { status: 500 });
  }
}
