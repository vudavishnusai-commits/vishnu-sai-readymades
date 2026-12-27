import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSession, SESSION_COOKIE_NAME, verifyPassword } from "@/lib/auth";
import { getLocalAuthDb } from "@/lib/local-auth-db";
import { getClientIp, peekRateLimit, rateLimit, resetRateLimit } from "@/lib/security";
import { verifySameOrigin } from "@/lib/authorization";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_ACTIVITY_COOKIE,
  AUTH_REFRESH_COOKIE,
  AUTH_REMEMBER_COOKIE,
  getMemberFromAccessToken,
  isRequestHttps,
  isSupabaseAuthConfigured,
  REMEMBER_TTL_SEC,
  resolveSafeAuthRedirect,
  SHORT_SESSION_TTL_SEC,
  supabaseGoTrue,
  syncCustomerProfile,
} from "@/lib/supabase-auth";

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  password: z.string().min(1).max(200),
  rememberMe: z.boolean().optional().default(false),
  next: z.string().max(240).optional(),
});

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Security check failed for this request origin. Please refresh the page and try again." },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const ipKey = `auth-login-ip:${ip}`;
  const ipCheck = peekRateLimit(ipKey, 15);
  if (!ipCheck.allowed) {
    return NextResponse.json(
      {
        error: "Too many failed sign-in attempts. Please wait a few minutes before trying again.",
        locked: true,
        retryAfterSec: ipCheck.retryAfterSec,
      },
      { status: 429, headers: { "Retry-After": String(ipCheck.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address and password." },
        { status: 400 }
      );
    }

    const rawId = parsed.data.identifier.toLowerCase();
    const acctKey = `auth-login-acct:${rawId}`;
    const acctCheck = peekRateLimit(acctKey, 8);
    if (!acctCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Account temporarily locked after repeated failed attempts. Please try again in a few minutes or reset your password.",
          locked: true,
          retryAfterSec: acctCheck.retryAfterSec,
        },
        { status: 429, headers: { "Retry-After": String(acctCheck.retryAfterSec) } }
      );
    }

    const isHttps = isRequestHttps(req.headers, req.nextUrl.protocol);
    const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: isHttps, path: "/" };

    // 1. Primary path: Supabase Auth (GoTrue) when configured
    if (isSupabaseAuthConfigured()) {
      if (!rawId.includes("@")) {
        rateLimit(ipKey, 15, 15 * 60_000);
        rateLimit(acctKey, 8, 15 * 60_000);
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }

      const tokenRes = await supabaseGoTrue<TokenResponse>("token?grant_type=password", {
        method: "POST",
        body: { email: rawId, password: parsed.data.password },
      });

      if (!tokenRes.ok || !tokenRes.data?.access_token) {
        if (tokenRes.errorCode === "email_not_confirmed") {
          return NextResponse.json(
            {
              error:
                "Please verify your email address before signing in. Check your inbox (and spam folder) for the verification link.",
            },
            { status: 403 }
          );
        }
        if (tokenRes.errorCode === "network_error" || tokenRes.status >= 500) {
          return NextResponse.json(
            {
              error:
                "Authentication service is temporarily unreachable. Please check your connection and try again.",
            },
            { status: 503 }
          );
        }
        if (tokenRes.status === 429) {
          return NextResponse.json(
            {
              error: "Too many failed attempts. Please wait a few minutes before signing in again.",
              locked: true,
            },
            { status: 429 }
          );
        }
        // Only count real credential failures toward lockout
        rateLimit(ipKey, 15, 15 * 60_000);
        rateLimit(acctKey, 8, 15 * 60_000);
        await new Promise((r) => setTimeout(r, 200));
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }

      const member = await getMemberFromAccessToken(tokenRes.data.access_token);
      if (!member) {
        return NextResponse.json(
          { error: "Unable to verify your session right now. Please try again." },
          { status: 502 }
        );
      }

      // Successful login resets account failure counter
      resetRateLimit(acctKey);
      void syncCustomerProfile(member);

      const verifiedFactor = member.factors.find((f) => f.status === "verified");
      const mfaRequired = Boolean(verifiedFactor && member.aal === "aal1");
      // Role strictly resolved from DB / app_metadata (never email string alone)
      const redirectTo = resolveSafeAuthRedirect(parsed.data.next, member.role);
      const maxAge = parsed.data.rememberMe ? REMEMBER_TTL_SEC : SHORT_SESSION_TTL_SEC;

      const res = NextResponse.json({
        ok: true,
        mfaRequired,
        factorId: verifiedFactor?.id || null,
        redirectTo: mfaRequired ? null : redirectTo,
        user: {
          id: member.id,
          email: member.email,
          fullName: member.fullName,
          avatarUrl: member.avatarUrl,
          role: member.role === "user" ? "user" : "member",
          emailConfirmed: member.emailConfirmed,
          mfaEnabled: member.mfaEnabled,
        },
      });

      // Clear any stale local admin cookie when signing in via Supabase Auth
      res.cookies.set(SESSION_COOKIE_NAME, "", { ...cookieBase, maxAge: 0 });
      res.cookies.set(AUTH_ACCESS_COOKIE, tokenRes.data.access_token, {
        ...cookieBase,
        maxAge: Math.min(tokenRes.data.expires_in || 3600, maxAge),
      });
      res.cookies.set(AUTH_REFRESH_COOKIE, tokenRes.data.refresh_token, {
        ...cookieBase,
        maxAge,
      });
      res.cookies.set(AUTH_REMEMBER_COOKIE, parsed.data.rememberMe ? "1" : "0", {
        ...cookieBase,
        maxAge,
      });
      res.cookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()), {
        ...cookieBase,
        maxAge,
      });
      return res;
    }

    // 2. Fallback strictly for pre-authorized local SQLite admin account when
    //    Supabase Auth is not yet configured.
    const db = getLocalAuthDb();
    if (!db) {
      await new Promise((r) => setTimeout(r, 200));
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const row = db
      .prepare("SELECT id, email, password_hash, name, role FROM admins WHERE LOWER(email) = ?")
      .get(rawId) as
      | { id: number; email: string; password_hash: string; name: string; role: string }
      | undefined;

    if (
      !row ||
      (row.role !== "owner" && row.role !== "manager") ||
      !verifyPassword(parsed.data.password, row.password_hash)
    ) {
      rateLimit(ipKey, 15, 15 * 60_000);
      rateLimit(acctKey, 8, 15 * 60_000);
      await new Promise((r) => setTimeout(r, 200));
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    resetRateLimit(acctKey);
    const { token, expiresAt } = createSession(row.id);
    const res = NextResponse.json({
      ok: true,
      mfaRequired: false,
      redirectTo: "/admin",
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      ...cookieBase,
      expires: new Date(expiresAt),
    });
    return res;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "Sign-in failed. Please try again." }, { status: 500 });
  }
}
