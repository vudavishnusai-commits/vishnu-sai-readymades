import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_ACTIVITY_COOKIE,
  AUTH_REFRESH_COOKIE,
  AUTH_REMEMBER_COOKIE,
  getAuthenticatedMember,
  getMemberFromAccessToken,
  isRequestHttps,
  isSupabaseAuthConfigured,
  refreshSupabaseSession,
  REMEMBER_TTL_SEC,
  SHORT_SESSION_TTL_SEC,
} from "@/lib/supabase-auth";

export async function GET(req: NextRequest) {
  let state = await getAuthenticatedMember();
  let refreshedTokens: { accessToken: string; refreshToken: string; expiresIn: number } | null = null;

  const refreshToken = req.cookies.get(AUTH_REFRESH_COOKIE)?.value;
  const remembered = req.cookies.get(AUTH_REMEMBER_COOKIE)?.value === "1";

  // Automatically refresh an expired/missing access token if refresh token is still valid
  if (!state.member && refreshToken && isSupabaseAuthConfigured()) {
    const refreshed = await refreshSupabaseSession(refreshToken);
    if (refreshed) {
      const member = await getMemberFromAccessToken(refreshed.accessToken);
      if (member) {
        refreshedTokens = refreshed;
        state = { configured: true, expired: false, member };
      }
    }
  }

  const res = NextResponse.json({
    configured: state.configured,
    expired: state.expired,
    authenticated: Boolean(state.member),
    user: state.member
      ? {
          id: state.member.id,
          email: state.member.email,
          fullName: state.member.fullName,
          avatarUrl: state.member.avatarUrl,
          role: state.member.role === "user" ? "user" : "member",
          emailConfirmed: state.member.emailConfirmed,
          provider: state.member.provider,
          mfaEnabled: state.member.mfaEnabled,
          aal: state.member.aal,
        }
      : null,
  });

  if (refreshedTokens) {
    const isHttps = isRequestHttps(req.headers, req.nextUrl.protocol);
    const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: isHttps, path: "/" };
    const maxAge = remembered ? REMEMBER_TTL_SEC : SHORT_SESSION_TTL_SEC;
    res.cookies.set(AUTH_ACCESS_COOKIE, refreshedTokens.accessToken, {
      ...cookieBase,
      maxAge: Math.min(refreshedTokens.expiresIn || 3600, maxAge),
    });
    res.cookies.set(AUTH_REFRESH_COOKIE, refreshedTokens.refreshToken, {
      ...cookieBase,
      maxAge,
    });
    res.cookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()), {
      ...cookieBase,
      maxAge,
    });
  }

  return res;
}
