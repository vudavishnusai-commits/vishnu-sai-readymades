import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authorization";
import { getAiAdminInsights } from "@/lib/db";
import { getExternalAiUsageToday } from "@/lib/security";

export async function GET(req: NextRequest) {
  // Business conversion rate, customer search terms & AI quota metrics are owner-only
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;
  try {
    const data = await getAiAdminInsights();
    return NextResponse.json({
      ...data,
      actual: {
        ...data.actual,
        externalAiQuotaToday: getExternalAiUsageToday(),
      },
    });
  } catch (err) {
    console.error("GET /api/admin/ai-insights error:", err);
    return NextResponse.json({ error: "Failed to load AI insights" }, { status: 500 });
  }
}
