import { NextResponse } from "next/server";
import { getPolicySettings, listPublishedPublicPolicies } from "@/lib/policies-db";

export const dynamic = "force-dynamic";

/**
 * Public read-only endpoint returning ONLY published policies and public compliance settings.
 * Unpublished drafts are never returned here.
 */
export async function GET() {
  try {
    const [policies, settingsState] = await Promise.all([
      listPublishedPublicPolicies(),
      getPolicySettings(),
    ]);
    return NextResponse.json({
      policies,
      settings: settingsState.settings,
    });
  } catch (err) {
    console.error("GET /api/policies error:", err);
    return NextResponse.json(
      { error: "Unable to load policies right now." },
      { status: 500 }
    );
  }
}
