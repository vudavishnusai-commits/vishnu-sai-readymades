/**
 * Server-only Supabase data layer for website legal policies, configurable
 * return/grievance settings, and registration policy acceptance records.
 * Gracefully falls back to unpublished draft templates if migration 006 has not
 * been run yet, while never leaking unpublished DB admin drafts to public visitors.
 */
import { cache } from "react";
import {
  DEFAULT_POLICY_SETTINGS,
  POLICY_SLUGS,
  buildDefaultPolicyRecord,
  isPolicySlug,
  type PolicyRecord,
  type PolicySettings,
  type PolicySlug,
  type PolicyStatus,
} from "./policies";
import {
  isSupabaseConfigured,
  supabaseInsertOne,
  supabaseRest,
} from "./supabase-admin";

const POLICY_CACHE_TTL_MS = 30_000;
const policyCache = new Map<string, { value: unknown; expiresAt: number }>();

export function invalidatePolicyCache(): void {
  policyCache.clear();
}

async function cachedPolicyFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = policyCache.get(key) as { value: T; expiresAt: number } | undefined;
  if (hit && hit.expiresAt > now) return hit.value;
  const value = await fetcher();
  policyCache.set(key, { value, expiresAt: now + POLICY_CACHE_TTL_MS });
  return value;
}

function isMissingTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("42P01") ||
    msg.includes("PGRST205") ||
    msg.includes("website_policies") ||
    msg.includes("policy_settings") ||
    msg.includes("policy_acceptances") ||
    msg.includes("does not exist") ||
    msg.includes("Could not find the table")
  );
}

function mapPolicyRow(row: Record<string, unknown>): PolicyRecord | null {
  const slug = String(row.slug || "");
  if (!isPolicySlug(slug)) return null;
  const status: PolicyStatus = row.status === "published" ? "published" : "draft";
  return {
    id: row.id !== null && row.id !== undefined ? Number(row.id) : null,
    slug,
    title: String(row.title || ""),
    short_description: String(row.short_description || ""),
    content: String(row.content || ""),
    version: String(row.version || "1.0"),
    status,
    effective_date: row.effective_date ? String(row.effective_date).slice(0, 10) : null,
    requires_owner_review:
      typeof row.requires_owner_review === "boolean" ? row.requires_owner_review : status !== "published",
    updated_by: row.updated_by ? String(row.updated_by) : null,
    created_at: row.created_at ? String(row.created_at) : null,
    updated_at: row.updated_at ? String(row.updated_at) : null,
    source: "database",
  };
}

function mapPolicySettingsRow(row: Record<string, unknown>): PolicySettings {
  return {
    legal_business_name: String(row.legal_business_name || DEFAULT_POLICY_SETTINGS.legal_business_name),
    gst_number: String(row.gst_number || ""),
    jurisdiction_city: String(row.jurisdiction_city || DEFAULT_POLICY_SETTINGS.jurisdiction_city),
    return_window_days:
      row.return_window_days === null || row.return_window_days === undefined || row.return_window_days === ""
        ? null
        : Number(row.return_window_days),
    exchange_window_days:
      row.exchange_window_days === null || row.exchange_window_days === undefined || row.exchange_window_days === ""
        ? null
        : Number(row.exchange_window_days),
    refund_processing_days: String(row.refund_processing_days || ""),
    grievance_officer_name: String(row.grievance_officer_name || ""),
    grievance_officer_designation: String(row.grievance_officer_designation || ""),
    grievance_officer_email: String(row.grievance_officer_email || ""),
    grievance_officer_phone: String(row.grievance_officer_phone || ""),
    grievance_ack_hours: Number(row.grievance_ack_hours || 48),
    grievance_resolution_days: Number(row.grievance_resolution_days || 30),
    updated_at: row.updated_at ? String(row.updated_at) : null,
  };
}

export const getPolicySettings = cache(async (): Promise<{
  settings: PolicySettings;
  tableReady: boolean;
}> => {
  if (!isSupabaseConfigured()) {
    return { settings: { ...DEFAULT_POLICY_SETTINGS }, tableReady: false };
  }
  try {
    return await cachedPolicyFetch("policy_settings", async () => {
      const rows = await supabaseRest<Array<Record<string, unknown>>>(
        "policy_settings?id=eq.1&select=*&limit=1"
      );
      if (rows && rows[0]) {
        return { settings: mapPolicySettingsRow(rows[0]), tableReady: true };
      }
      return { settings: { ...DEFAULT_POLICY_SETTINGS }, tableReady: true };
    });
  } catch (err) {
    if (!isMissingTableError(err)) {
      console.error("getPolicySettings error:", err);
    }
    return { settings: { ...DEFAULT_POLICY_SETTINGS }, tableReady: false };
  }
});

/**
 * Public read: strictly queries `status = 'published'` from Supabase.
 * Unpublished admin DB edits stay strictly private inside the admin panel.
 * If a policy is not yet published, returns the safe default draft preview.
 */
export const getPublicPolicyBySlug = cache(async (slug: PolicySlug): Promise<PolicyRecord> => {
  if (isSupabaseConfigured()) {
    try {
      const cached = await cachedPolicyFetch<PolicyRecord | null>(`pub_policy:${slug}`, async () => {
        const rows = await supabaseRest<Array<Record<string, unknown>>>(
          `website_policies?slug=eq.${encodeURIComponent(slug)}&status=eq.published&select=*&limit=1`
        );
        return rows && rows[0] ? mapPolicyRow(rows[0]) : null;
      });
      if (cached) return cached;
    } catch (err) {
      if (!isMissingTableError(err)) {
        console.error("getPublicPolicyBySlug error:", err);
      }
    }
  }
  return buildDefaultPolicyRecord(slug);
});

/**
 * Public list: returns published DB rows only (never unpublished admin drafts).
 */
export async function listPublishedPublicPolicies(): Promise<PolicyRecord[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const rows = await supabaseRest<Array<Record<string, unknown>>>(
      "website_policies?status=eq.published&select=*&order=slug.asc"
    );
    return rows.map(mapPolicyRow).filter((p): p is PolicyRecord => Boolean(p));
  } catch (err) {
    if (!isMissingTableError(err)) {
      console.error("listPublishedPublicPolicies error:", err);
    }
    return [];
  }
}

/**
 * Admin read: merges DB rows (draft + published) over default draft templates.
 */
export async function listAllPoliciesForAdmin(): Promise<{
  policies: PolicyRecord[];
  tableReady: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return {
      policies: POLICY_SLUGS.map(buildDefaultPolicyRecord),
      tableReady: false,
    };
  }
  try {
    const rows = await supabaseRest<Array<Record<string, unknown>>>(
      "website_policies?select=*&order=slug.asc"
    );
    const bySlug = new Map<PolicySlug, PolicyRecord>();
    for (const row of rows) {
      const mapped = mapPolicyRow(row);
      if (mapped) bySlug.set(mapped.slug, mapped);
    }
    return {
      policies: POLICY_SLUGS.map((slug) => bySlug.get(slug) || buildDefaultPolicyRecord(slug)),
      tableReady: true,
    };
  } catch (err) {
    if (!isMissingTableError(err)) {
      console.error("listAllPoliciesForAdmin error:", err);
    }
    return {
      policies: POLICY_SLUGS.map(buildDefaultPolicyRecord),
      tableReady: false,
    };
  }
}

export async function upsertPolicy(input: {
  slug: PolicySlug;
  title: string;
  short_description: string;
  content: string;
  version: string;
  status: PolicyStatus;
  effective_date: string | null;
  updated_by: string;
}): Promise<PolicyRecord> {
  const payload = {
    slug: input.slug,
    title: input.title.trim(),
    short_description: input.short_description.trim(),
    content: input.content,
    version: input.version.trim() || "1.0",
    status: input.status,
    effective_date: input.effective_date || (input.status === "published" ? new Date().toISOString().slice(0, 10) : null),
    requires_owner_review: input.status !== "published",
    updated_by: input.updated_by,
    updated_at: new Date().toISOString(),
  };

  const rows = await supabaseRest<Array<Record<string, unknown>>>(
    "website_policies?on_conflict=slug",
    {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(payload),
    }
  );
  const mapped = rows && rows[0] ? mapPolicyRow(rows[0]) : null;
  if (!mapped) {
    throw new Error("Policy save did not return a valid record.");
  }
  invalidatePolicyCache();
  return mapped;
}

export async function savePolicySettings(input: PolicySettings): Promise<PolicySettings> {
  const payload = {
    id: 1,
    legal_business_name: input.legal_business_name.trim() || "Vishnu Sai Readymades",
    gst_number: input.gst_number.trim(),
    jurisdiction_city: input.jurisdiction_city.trim() || "Ongole, Andhra Pradesh, India",
    return_window_days: input.return_window_days,
    exchange_window_days: input.exchange_window_days,
    refund_processing_days: input.refund_processing_days.trim(),
    grievance_officer_name: input.grievance_officer_name.trim(),
    grievance_officer_designation: input.grievance_officer_designation.trim(),
    grievance_officer_email: input.grievance_officer_email.trim(),
    grievance_officer_phone: input.grievance_officer_phone.trim(),
    grievance_ack_hours: input.grievance_ack_hours,
    grievance_resolution_days: input.grievance_resolution_days,
    updated_at: new Date().toISOString(),
  };

  const rows = await supabaseRest<Array<Record<string, unknown>>>(
    "policy_settings?on_conflict=id",
    {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(payload),
    }
  );
  invalidatePolicyCache();
  return rows && rows[0] ? mapPolicySettingsRow(rows[0]) : mapPolicySettingsRow(payload);
}

/**
 * Best-effort audit record when a customer accepts Terms & Privacy during registration.
 */
export async function recordPolicyAcceptance(input: {
  user_id?: string | null;
  email: string;
  terms_version: string;
  privacy_version: string;
  source?: string;
}): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabaseInsertOne("policy_acceptances", {
      user_id: input.user_id || null,
      email: input.email.toLowerCase(),
      terms_version: input.terms_version,
      privacy_version: input.privacy_version,
      source: input.source || "registration",
      accepted_at: new Date().toISOString(),
    });
  } catch (err) {
    if (!isMissingTableError(err)) {
      console.error("recordPolicyAcceptance error:", err);
    }
  }
}
