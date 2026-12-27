import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "./auth";
import { getAuthenticatedMember } from "./supabase-auth";
import type { AdminUser } from "./types";

export type AllowedRole = "owner" | "manager";

export interface AuthGuardSuccess {
  ok: true;
  admin: AdminUser;
}

export interface AuthGuardFailure {
  ok: false;
  response: NextResponse;
}

/**
 * Verifies same-origin header on mutating cookie-authenticated requests
 * as defense-in-depth against CSRF, respecting Vercel/proxy forwarded host headers.
 */
export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser clients / same-origin requests without Origin header
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const candidates = new Set<string>();
    const fwdHost = req.headers.get("x-forwarded-host");
    if (fwdHost) {
      const first = fwdHost.split(",")[0]?.trim().toLowerCase();
      if (first) candidates.add(first);
    }
    const host = req.headers.get("host")?.trim().toLowerCase();
    if (host) candidates.add(host);
    if (req.nextUrl.host) candidates.add(req.nextUrl.host.toLowerCase());
    return candidates.has(originHost);
  } catch {
    return false;
  }
}

/**
 * Reusable server-side authentication + RBAC guard.
 * Returns 401 when unauthenticated, 403 when authenticated with insufficient role
 * or failed CSRF origin check.
 */
export async function requireRole(
  req: NextRequest,
  allowedRoles: AllowedRole[]
): Promise<AuthGuardSuccess | AuthGuardFailure> {
  if (
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    !verifySameOrigin(req)
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cross-origin request forbidden." },
        { status: 403 }
      ),
    };
  }

  let admin = await getCurrentAdmin();

  // Also accept an authenticated Supabase Auth user strictly verified via DB role
  if (!admin) {
    const { member } = await getAuthenticatedMember();
    if (member) {
      const normalizedRole = member.role === "admin" ? "owner" : member.role;
      if (normalizedRole !== "owner" && normalizedRole !== "manager") {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "Forbidden: access denied." },
            { status: 403 }
          ),
        };
      }
      admin = {
        id: 0,
        email: member.email,
        name: member.fullName,
        role: normalizedRole,
      };
    }
  }

  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!allowedRoles.includes(admin.role as AllowedRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: insufficient role permissions." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin };
}

/**
 * Reusable IDOR-prevention check for user-owned resources (e.g., orders, invoices,
 * profiles, wishlist alerts). Verifies strict server-side ownership OR explicit role.
 * Never trusts client-supplied owner IDs.
 */
export function canAccessOwnedResource(params: {
  actorId: string | number | null | undefined;
  actorRole: string | null | undefined;
  resourceOwnerId: string | number | null | undefined;
  privilegedRoles?: AllowedRole[];
}): boolean {
  const roles = params.privilegedRoles ?? ["owner"];
  if (params.actorRole && roles.includes(params.actorRole as AllowedRole)) {
    return true;
  }
  if (
    params.actorId === null ||
    params.actorId === undefined ||
    params.resourceOwnerId === null ||
    params.resourceOwnerId === undefined
  ) {
    return false;
  }
  return String(params.actorId) === String(params.resourceOwnerId);
}
