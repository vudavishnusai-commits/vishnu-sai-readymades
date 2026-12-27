import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { logAdminActivity } from "@/lib/db";
import { supabaseRest } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const toggleSchema = z.object({
  userId: z.string().uuid("Invalid customer ID."),
  active: z.boolean(),
});

interface SupabaseAuthUserRow {
  id: string;
  email?: string;
  created_at?: string;
  last_sign_in_at?: string | null;
  email_confirmed_at?: string | null;
  banned_until?: string | null;
  app_metadata?: { provider?: string; role?: string };
  user_metadata?: { full_name?: string; name?: string };
}

function getAuthAdminHeaders() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url, headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" } };
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  const cfg = getAuthAdminHeaders();
  if (!cfg) {
    return NextResponse.json({ error: "Supabase Auth admin API is not configured." }, { status: 503 });
  }

  try {
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const status = (req.nextUrl.searchParams.get("status") || "all").toLowerCase();

    const [usersRes, alerts, enquiries] = await Promise.all([
      fetch(`${cfg.url}/auth/v1/admin/users?page=1&per_page=500`, {
        headers: cfg.headers,
        cache: "no-store",
      }),
      supabaseRest<Array<{ user_id: string | null }>>("wishlist_alerts?select=user_id").catch(() => []),
      supabaseRest<Array<{ user_id: string | null }>>("enquiries?select=user_id").catch(() => []),
    ]);

    if (!usersRes.ok) {
      return NextResponse.json({ error: "Unable to fetch registered customers." }, { status: 500 });
    }
    const payload = (await usersRes.json()) as { users?: SupabaseAuthUserRow[] };
    const alertCounts = new Map<string, number>();
    for (const a of alerts) {
      if (a.user_id) alertCounts.set(a.user_id, (alertCounts.get(a.user_id) || 0) + 1);
    }
    const enqCounts = new Map<string, number>();
    for (const e of enquiries) {
      if (e.user_id) enqCounts.set(e.user_id, (enqCounts.get(e.user_id) || 0) + 1);
    }

    const now = Date.now();
    // Never return passwords, hashes, tokens, or raw metadata blobs
    let customers = (payload.users || []).map((u) => {
      const bannedUntil = u.banned_until ? new Date(u.banned_until).getTime() : 0;
      const isActive = !(bannedUntil > now);
      return {
        id: u.id,
        email: u.email || "",
        full_name: u.user_metadata?.full_name || u.user_metadata?.name || (u.email || "").split("@")[0] || "Customer",
        provider: u.app_metadata?.provider || "email",
        role: u.app_metadata?.role === "owner" ? "owner" : "customer",
        email_verified: Boolean(u.email_confirmed_at),
        is_active: isActive,
        created_at: u.created_at || "",
        last_sign_in_at: u.last_sign_in_at || null,
        wishlist_alerts: alertCounts.get(u.id) || 0,
        enquiries_count: enqCounts.get(u.id) || 0,
      };
    });

    if (status === "active") customers = customers.filter((c) => c.is_active);
    if (status === "inactive") customers = customers.filter((c) => !c.is_active);
    if (q) {
      customers = customers.filter((c) =>
        `${c.full_name} ${c.email} ${c.provider}`.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ customers, total: customers.length });
  } catch (err) {
    console.error("GET /api/admin/customers error:", err);
    return NextResponse.json({ error: "Failed to load customers." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  const cfg = getAuthAdminHeaders();
  if (!cfg) {
    return NextResponse.json({ error: "Supabase Auth admin API is not configured." }, { status: 503 });
  }

  try {
    const parsed = toggleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const { userId, active } = parsed.data;

    // Prevent owner from accidentally deactivating their own account
    const checkRes = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      headers: cfg.headers,
      cache: "no-store",
    });
    if (!checkRes.ok) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }
    const target = (await checkRes.json()) as SupabaseAuthUserRow;
    if (target.app_metadata?.role === "owner" && !active) {
      return NextResponse.json(
        { error: "Cannot deactivate the primary owner administrator account." },
        { status: 400 }
      );
    }

    const updateRes = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: "PUT",
      headers: cfg.headers,
      body: JSON.stringify({
        ban_duration: active ? "none" : "87600h",
      }),
    });
    if (!updateRes.ok) {
      return NextResponse.json({ error: "Failed to update account status." }, { status: 500 });
    }

    await logAdminActivity(
      guard.admin.name,
      "customer_status",
      `${active ? "Activated" : "Deactivated"} customer account (${userId.slice(0, 8)}…)`
    );
    return NextResponse.json({ ok: true, userId, is_active: active });
  } catch (err) {
    console.error("PATCH /api/admin/customers error:", err);
    return NextResponse.json({ error: "Failed to update customer." }, { status: 500 });
  }
}
