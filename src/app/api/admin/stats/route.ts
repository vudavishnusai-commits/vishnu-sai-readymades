import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authorization";
import { getAdminStats } from "@/lib/db";

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  try {
    return NextResponse.json({ stats: await getAdminStats() });
  } catch (err) {
    console.error("GET /api/admin/stats error:", err);
    return NextResponse.json({ error: "Failed to load stats" }, { status: 500 });
  }
}
