import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_ACTIVITY_COOKIE,
  AUTH_OAUTH_VERIFIER_COOKIE,
  AUTH_REFRESH_COOKIE,
  AUTH_REMEMBER_COOKIE,
  getMemberFromAccessToken,
  getRequestOrigin,
  isRequestHttps,
  isSupabaseAuthConfigured,
  resolveSafeAuthRedirect,
  SHORT_SESSION_TTL_SEC,
  supabaseGoTrue,
  syncCustomerProfile,
} from "@/lib/supabase-auth";

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req.headers, req.nextUrl.origin);
  const isHttps = isRequestHttps(req.headers, req.nextUrl.protocol);
  const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: isHttps, path: "/" };

  const clearVerifier = (res: NextResponse) => {
    res.cookies.set(AUTH_OAUTH_VERIFIER_COOKIE, "", { ...cookieBase, maxAge: 0 });
    return res;
  };

  if (!isSupabaseAuthConfigured()) {
    return clearVerifier(
      NextResponse.redirect(new URL("/login?error=oauth_unconfigured", origin))
    );
  }

  const code = req.nextUrl.searchParams.get("code");
  const nextRaw = req.nextUrl.searchParams.get("next");
  const oauthErr = req.nextUrl.searchParams.get("error");
  const errorDesc = req.nextUrl.searchParams.get("error_description");

  if (oauthErr === "access_denied" || /cancel|denied/i.test(errorDesc || "")) {
    return clearVerifier(
      NextResponse.redirect(new URL("/login?error=oauth_cancelled", origin))
    );
  }

  if (oauthErr || errorDesc) {
    return clearVerifier(
      NextResponse.redirect(new URL("/login?error=oauth_failed", origin))
    );
  }

  if (!code) {
    // Email confirmation link verified without PKCE code; invite user to sign in
    return clearVerifier(
      NextResponse.redirect(new URL("/login?status=verified", origin))
    );
  }

  const verifier = req.cookies.get(AUTH_OAUTH_VERIFIER_COOKIE)?.value || "";
  const exchange = await supabaseGoTrue<{
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  }>("token?grant_type=pkce", {
    method: "POST",
    body: verifier ? { auth_code: code, code_verifier: verifier } : { auth_code: code },
  });

  if (!exchange.ok || !exchange.data?.access_token) {
    return clearVerifier(
      NextResponse.redirect(new URL("/login?error=oauth_failed", origin))
    );
  }

  const member = await getMemberFromAccessToken(exchange.data.access_token);
  if (!member) {
    return clearVerifier(
      NextResponse.redirect(new URL("/login?error=oauth_failed", origin))
    );
  }

  await syncCustomerProfile(member);
  const target = resolveSafeAuthRedirect(nextRaw, member.role);
  const res = NextResponse.redirect(new URL(target, origin));
  clearVerifier(res);

  res.cookies.set(AUTH_ACCESS_COOKIE, exchange.data.access_token, {
    ...cookieBase,
    maxAge: exchange.data.expires_in || 3600,
  });
  if (exchange.data.refresh_token) {
    res.cookies.set(AUTH_REFRESH_COOKIE, exchange.data.refresh_token, {
      ...cookieBase,
      maxAge: SHORT_SESSION_TTL_SEC,
    });
  }
  res.cookies.set(AUTH_REMEMBER_COOKIE, "0", {
    ...cookieBase,
    maxAge: SHORT_SESSION_TTL_SEC,
  });
  res.cookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()), {
    ...cookieBase,
    maxAge: SHORT_SESSION_TTL_SEC,
  });

  return res;
}
