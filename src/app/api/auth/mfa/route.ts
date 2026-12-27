import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/security";
import { verifySameOrigin } from "@/lib/authorization";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_ACTIVITY_COOKIE,
  AUTH_REFRESH_COOKIE,
  getMemberFromAccessToken,
  isSupabaseAuthConfigured,
  resolveSafeAuthRedirect,
  SHORT_SESSION_TTL_SEC,
  supabaseGoTrue,
} from "@/lib/supabase-auth";

const mfaVerifySchema = z.object({
  action: z.literal("verify"),
  factorId: z.string().min(4).max(120),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit authenticator code."),
  next: z.string().max(240).optional(),
});

const mfaEnrollSchema = z.object({
  action: z.literal("enroll"),
  friendlyName: z.string().trim().min(2).max(60).optional().default("Authenticator App"),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json(
      { error: "Two-factor authentication requires live Supabase Auth configuration." },
      { status: 503 }
    );
  }

  const accessToken = req.cookies.get(AUTH_ACCESS_COOKIE)?.value;
  if (!accessToken) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = rateLimit(`auth-mfa:${ip}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();

    if (body?.action === "enroll") {
      const parsed = mfaEnrollSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid enrollment request." }, { status: 400 });
      }
      const enrollRes = await supabaseGoTrue<{
        id: string;
        type: string;
        totp?: { qr_code?: string; secret?: string; uri?: string };
      }>("factors", {
        method: "POST",
        accessToken,
        body: { factor_type: "totp", friendly_name: parsed.data.friendlyName },
      });
      if (!enrollRes.ok || !enrollRes.data?.id) {
        return NextResponse.json(
          { error: enrollRes.errorMessage || "Unable to start 2FA setup." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        factorId: enrollRes.data.id,
        qrCode: enrollRes.data.totp?.qr_code || null,
        secret: enrollRes.data.totp?.secret || null,
        uri: enrollRes.data.totp?.uri || null,
      });
    }

    const parsed = mfaVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a valid 6-digit code." },
        { status: 400 }
      );
    }

    const challenge = await supabaseGoTrue<{ id: string }>(
      `factors/${encodeURIComponent(parsed.data.factorId)}/challenge`,
      { method: "POST", accessToken, body: {} }
    );
    if (!challenge.ok || !challenge.data?.id) {
      return NextResponse.json({ error: "Could not start MFA challenge." }, { status: 400 });
    }

    const verify = await supabaseGoTrue<{
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    }>(`factors/${encodeURIComponent(parsed.data.factorId)}/verify`, {
      method: "POST",
      accessToken,
      body: {
        challenge_id: challenge.data.id,
        code: parsed.data.code,
      },
    });

    if (!verify.ok || !verify.data?.access_token) {
      return NextResponse.json({ error: "Invalid or expired 6-digit code." }, { status: 401 });
    }

    const member = await getMemberFromAccessToken(verify.data.access_token);
    const redirectTo = resolveSafeAuthRedirect(parsed.data.next, member?.role || "user");
    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" || req.nextUrl.protocol === "https:";
    const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: isHttps, path: "/" };

    const res = NextResponse.json({ ok: true, redirectTo });
    res.cookies.set(AUTH_ACCESS_COOKIE, verify.data.access_token, {
      ...cookieBase,
      maxAge: verify.data.expires_in || 3600,
    });
    if (verify.data.refresh_token) {
      res.cookies.set(AUTH_REFRESH_COOKIE, verify.data.refresh_token, {
        ...cookieBase,
        maxAge: SHORT_SESSION_TTL_SEC,
      });
    }
    res.cookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()), {
      ...cookieBase,
      maxAge: SHORT_SESSION_TTL_SEC,
    });
    return res;
  } catch (err) {
    console.error("POST /api/auth/mfa error:", err);
    return NextResponse.json({ error: "MFA verification failed." }, { status: 500 });
  }
}
