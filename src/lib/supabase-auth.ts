/**
 * Server-only Supabase Auth (GoTrue REST) helper.
 *
 * Uses Supabase's established authentication service — ZERO custom password hashing
 * or dummy authentication for customer accounts.
 *
 * Required environment variables for live auth:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   (Optional, server-only) SUPABASE_SERVICE_ROLE_KEY for checking public.admin_users roles
 */
import { cookies } from "next/headers";

export const AUTH_ACCESS_COOKIE = "vsr_sb_access";
export const AUTH_REFRESH_COOKIE = "vsr_sb_refresh";
export const AUTH_REMEMBER_COOKIE = "vsr_sb_remember";
export const AUTH_ACTIVITY_COOKIE = "vsr_sb_active";
export const AUTH_OAUTH_VERIFIER_COOKIE = "vsr_oauth_verifier";

// Automatic inactivity timeout: 30 min (or 7 days when "Remember me" is enabled)
export const INACTIVITY_TTL_MS = 30 * 60 * 1000;
export const REMEMBER_TTL_SEC = 60 * 60 * 24 * 7;
export const SHORT_SESSION_TTL_SEC = 60 * 60 * 12;

export type AppUserRole = "owner" | "manager" | "admin" | "user";

export interface AuthenticatedMember {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: AppUserRole;
  emailConfirmed: boolean;
  provider: string;
  mfaEnabled: boolean;
  factors: Array<{ id: string; friendly_name?: string; factor_type: string; status: string }>;
  aal: "aal1" | "aal2";
}

export interface SupabaseAuthConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseAuthConfig(): SupabaseAuthConfig | null {
  if (typeof window !== "undefined") {
    throw new Error("supabase-auth.ts is server-only and must never run in the browser.");
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(getSupabaseAuthConfig());
}

let googleCache: { enabled: boolean; checkedAt: number } | null = null;

/**
 * Checks whether Google OAuth is enabled in Supabase Auth settings.
 * Cached for 5 minutes; fails closed to false if unreachable or unconfigured.
 */
export async function isGoogleOAuthEnabled(): Promise<boolean> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg) return false;
  if (googleCache && Date.now() - googleCache.checkedAt < 5 * 60_000) {
    return googleCache.enabled;
  }
  try {
    const res = await fetch(`${cfg.url}/auth/v1/settings`, {
      headers: { apikey: cfg.anonKey },
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { external?: { google?: boolean } };
    const enabled = Boolean(json?.external?.google);
    googleCache = { enabled, checkedAt: Date.now() };
    return enabled;
  } catch {
    return false;
  }
}

export function getRequestOrigin(headers: Headers, fallbackOrigin?: string): string {
  const fwdHost = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = fwdHost || headers.get("host")?.trim();
  const fwdProto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
    const proto = fwdProto || (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }
  return getSiteOrigin(fallbackOrigin);
}

export function isRequestHttps(headers: Headers, fallbackProtocol?: string): boolean {
  const fwdProto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (fwdProto) return fwdProto === "https";
  return fallbackProtocol === "https:";
}

export function getSiteOrigin(reqOrigin?: string): string {
  if (reqOrigin && /^https?:\/\//i.test(reqOrigin)) {
    return reqOrigin.replace(/\/+$/, "");
  }
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  return "http://localhost:3005";
}

export function resolveSafeAuthRedirect(raw: string | null | undefined, role: AppUserRole): string {
  const isPrivileged = role === "owner" || role === "manager" || role === "admin";
  const defaultTarget = isPrivileged ? "/admin" : "/";
  if (!raw || typeof raw !== "string") return defaultTarget;
  // Prevent open redirects: allow only single-slash relative paths on this origin
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return defaultTarget;
  }
  if (raw.startsWith("/admin") && !isPrivileged) {
    return "/";
  }
  return raw;
}

export async function supabaseGoTrue<T>(
  path: string,
  options: {
    method?: string;
    body?: Record<string, unknown>;
    accessToken?: string;
  } = {}
): Promise<{ ok: boolean; status: number; data: T | null; errorMessage: string; errorCode: string }> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg) {
    return {
      ok: false,
      status: 503,
      data: null,
      errorMessage:
        "Authentication provider (Supabase Auth) is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to activate live sign-in.",
      errorCode: "auth_unconfigured",
    };
  }

  const headers: Record<string, string> = {
    apikey: cfg.anonKey,
    "Content-Type": "application/json",
  };
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${cfg.url}/auth/v1/${path.replace(/^\/+/, "")}`, {
        method: options.method || "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          (json && (json.msg || json.error_description || json.message || json.error)) ||
          "Authentication request failed.";
        const code = (json && (json.error_code || json.code || json.error)) || "";
        return {
          ok: false,
          status: res.status,
          data: null,
          errorMessage: String(msg),
          errorCode: String(code),
        };
      }

      return { ok: true, status: res.status, data: json as T, errorMessage: "", errorCode: "" };
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      return {
        ok: false,
        status: 502,
        data: null,
        errorMessage: "Unable to reach the authentication service right now. Please try again.",
        errorCode: "network_error",
      };
    }
  }
  return {
    ok: false,
    status: 502,
    data: null,
    errorMessage: "Unable to reach the authentication service right now.",
    errorCode: "network_error",
  };
}

export async function refreshSupabaseSession(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
} | null> {
  if (!refreshToken) return null;
  const res = await supabaseGoTrue<{
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  }>("token?grant_type=refresh_token", {
    method: "POST",
    body: { refresh_token: refreshToken },
  });
  if (!res.ok || !res.data?.access_token) return null;
  return {
    accessToken: res.data.access_token,
    refreshToken: res.data.refresh_token || refreshToken,
    expiresIn: res.data.expires_in || 3600,
  };
}

interface GoTrueUserPayload {
  id: string;
  email?: string;
  email_confirmed_at?: string | null;
  confirmed_at?: string | null;
  app_metadata?: { provider?: string; role?: string };
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  };
  factors?: Array<{ id: string; friendly_name?: string; factor_type: string; status: string }>;
}

function safeAvatarUrl(raw: string | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Best-effort upsert of customer profile info into public.profiles when migration 005 is applied.
 * Never grants admin privileges and never blocks login if the table isn't created yet.
 */
export async function syncCustomerProfile(member: AuthenticatedMember): Promise<void> {
  const cfg = getSupabaseAuthConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!cfg || !serviceKey) return;
  try {
    await fetch(`${cfg.url}/rest/v1/profiles?on_conflict=id`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        id: member.id,
        email: member.email,
        full_name: member.fullName,
        avatar_url: member.avatarUrl,
        provider: member.provider,
        updated_at: new Date().toISOString(),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Non-fatal: login still succeeds if public.profiles hasn't been migrated yet
  }
}

async function resolveRole(user: GoTrueUserPayload): Promise<AppUserRole> {
  const metaRole = user.app_metadata?.role?.toLowerCase();
  if (metaRole === "owner" || metaRole === "manager" || metaRole === "admin") {
    return metaRole;
  }

  const cfg = getSupabaseAuthConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (cfg && serviceKey) {
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ role?: string }>;
        const dbRole = rows?.[0]?.role?.toLowerCase();
        if (dbRole === "owner" || dbRole === "manager" || dbRole === "admin") {
          return dbRole;
        }
      }
    } catch {
      // Fail closed to least-privilege regular user role
    }
  }
  return "user";
}

function decodeJwtAal(token: string): "aal1" | "aal2" {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return "aal1";
    const json = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    return json?.aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}

export async function getMemberFromAccessToken(
  accessToken: string
): Promise<AuthenticatedMember | null> {
  const res = await supabaseGoTrue<GoTrueUserPayload>("user", { accessToken });
  if (!res.ok || !res.data?.id) return null;

  const user = res.data;
  const role = await resolveRole(user);
  const factors = Array.isArray(user.factors) ? user.factors : [];
  const mfaEnabled = factors.some((f) => f.status === "verified");

  return {
    id: user.id,
    email: user.email || "",
    fullName:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      (user.email ? user.email.split("@")[0] : "Member"),
    avatarUrl: safeAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture),
    role,
    emailConfirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
    provider: user.app_metadata?.provider || "email",
    mfaEnabled,
    factors,
    aal: decodeJwtAal(accessToken),
  };
}

export async function getAuthenticatedMember(): Promise<{
  configured: boolean;
  expired: boolean;
  member: AuthenticatedMember | null;
}> {
  if (!isSupabaseAuthConfigured()) {
    return { configured: false, expired: false, member: null };
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_ACCESS_COOKIE)?.value;
  const lastActiveRaw = cookieStore.get(AUTH_ACTIVITY_COOKIE)?.value;
  const remembered = cookieStore.get(AUTH_REMEMBER_COOKIE)?.value === "1";

  if (!accessToken) {
    return { configured: true, expired: false, member: null };
  }

  // Enforce automatic inactivity expiry for non-remembered sessions
  if (!remembered && lastActiveRaw) {
    const lastActive = Number(lastActiveRaw);
    if (Number.isFinite(lastActive) && Date.now() - lastActive > INACTIVITY_TTL_MS) {
      return { configured: true, expired: true, member: null };
    }
  }

  const member = await getMemberFromAccessToken(accessToken);
  return { configured: true, expired: !member, member };
}
