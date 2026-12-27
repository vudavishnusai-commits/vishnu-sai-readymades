import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { getStoreSettings, logAdminActivity } from "@/lib/db";
import { POLICY_SLUGS, type PolicySlug } from "@/lib/policies";
import {
  getPolicySettings,
  listAllPoliciesForAdmin,
  savePolicySettings,
  upsertPolicy,
} from "@/lib/policies-db";

const policySlugEnum = z.enum(POLICY_SLUGS as [PolicySlug, ...PolicySlug[]]);

const updatePolicySchema = z.object({
  kind: z.literal("policy"),
  slug: policySlugEnum,
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(140),
  short_description: z.string().trim().max(320).default(""),
  content: z.string().min(20, "Policy content is too short.").max(40000),
  version: z.string().trim().min(1).max(32).default("1.0"),
  status: z.enum(["draft", "published"]),
  effective_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format for effective date.")
    .nullable()
    .optional(),
});

const updateSettingsSchema = z.object({
  kind: z.literal("settings"),
  legal_business_name: z.string().trim().min(2).max(160),
  gst_number: z.string().trim().max(32).default(""),
  jurisdiction_city: z.string().trim().min(2).max(160),
  return_window_days: z.number().int().min(0).max(365).nullable(),
  exchange_window_days: z.number().int().min(0).max(365).nullable(),
  refund_processing_days: z.string().trim().max(160).default(""),
  grievance_officer_name: z.string().trim().max(120).default(""),
  grievance_officer_designation: z.string().trim().max(120).default(""),
  grievance_officer_email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid grievance email.")
    .default(""),
  grievance_officer_phone: z.string().trim().max(40).default(""),
  grievance_ack_hours: z.number().int().min(1).max(720),
  grievance_resolution_days: z.number().int().min(1).max(180),
});

const patchSchema = z.discriminatedUnion("kind", [
  updatePolicySchema,
  updateSettingsSchema,
]);

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const [policyListState, policySettingsState, storeSettings] = await Promise.all([
      listAllPoliciesForAdmin(),
      getPolicySettings(),
      getStoreSettings(),
    ]);

    return NextResponse.json({
      policies: policyListState.policies,
      policySettings: policySettingsState.settings,
      storeSettings,
      tableReady: policyListState.tableReady && policySettingsState.tableReady,
    });
  } catch (err) {
    console.error("GET /api/admin/policies error:", err);
    return NextResponse.json({ error: "Failed to load policy management data." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  // Editing legal policies, publication status, and grievance officer details is strictly owner-only
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid policy update payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.kind === "policy") {
      const saved = await upsertPolicy({
        slug: d.slug,
        title: d.title,
        short_description: d.short_description,
        content: d.content,
        version: d.version,
        status: d.status,
        effective_date: d.effective_date ?? null,
        updated_by: guard.admin.email,
      });
      await logAdminActivity(
        guard.admin.name,
        "policy_update",
        `${d.status === "published" ? "Published" : "Saved draft"} ${d.slug} (v${saved.version})`
      );
      return NextResponse.json({ ok: true, policy: saved });
    }

    const savedSettings = await savePolicySettings({
      legal_business_name: d.legal_business_name,
      gst_number: d.gst_number,
      jurisdiction_city: d.jurisdiction_city,
      return_window_days: d.return_window_days,
      exchange_window_days: d.exchange_window_days,
      refund_processing_days: d.refund_processing_days,
      grievance_officer_name: d.grievance_officer_name,
      grievance_officer_designation: d.grievance_officer_designation,
      grievance_officer_email: d.grievance_officer_email,
      grievance_officer_phone: d.grievance_officer_phone,
      grievance_ack_hours: d.grievance_ack_hours,
      grievance_resolution_days: d.grievance_resolution_days,
      updated_at: new Date().toISOString(),
    });
    await logAdminActivity(
      guard.admin.name,
      "policy_settings_update",
      "Updated legal, return window & grievance officer settings"
    );
    return NextResponse.json({ ok: true, policySettings: savedSettings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (
      msg.includes("42P01") ||
      msg.includes("PGRST205") ||
      msg.includes("website_policies") ||
      msg.includes("policy_settings") ||
      msg.includes("does not exist")
    ) {
      return NextResponse.json(
        {
          error:
            "Policy database tables are not created yet. Run supabase/migrations/006_website_policies.sql in Supabase SQL Editor first.",
          migrationRequired: true,
        },
        { status: 503 }
      );
    }
    console.error("PATCH /api/admin/policies error:", err);
    return NextResponse.json({ error: "Failed to save policy changes." }, { status: 500 });
  }
}
