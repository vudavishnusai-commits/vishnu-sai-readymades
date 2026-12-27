import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_OAUTH_VERIFIER_COOKIE,
  getRequestOrigin,
  getSupabaseAuthConfig,
  isGoogleOAuthEnabled,
  isRequestHttps,
} from "@/lib/supabase-auth";

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req.headers, req.nextUrl.origin);
  const cfg = getSupabaseAuthConfig();
  if (!cfg || !(await isGoogleOAuthEnabled())) {
    return NextResponse.redirect(new URL("/login?error=oauth_unconfigured", origin));
  }

  const nextPath = req.nextUrl.searchParams.get("next") || "/";
  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") && !nextPath.includes("\\")
      ? nextPath
      : "/";

  // Generate PKCE S256 verifier + challenge required by Supabase GoTrue /token?grant_type=pkce
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");

  const callbackUrl = `${origin}/api/auth/callback?next=${encodeURIComponent(safeNext)}`;
  const authorizeUrl =
    `${cfg.url}/auth/v1/authorize?provider=google` +
    `&redirect_to=${encodeURIComponent(callbackUrl)}` +
    `&code_challenge=${encodeURIComponent(challenge)}` +
    `&code_challenge_method=s256`;

  const res = NextResponse.redirect(authorizeUrl);
  res.cookies.set(AUTH_OAUTH_VERIFIER_COOKIE, verifier, {
    httpOnly: true,
    sameSite: "lax",
    secure: isRequestHttps(req.headers, req.nextUrl.protocol),
    path: "/",
    maxAge: 600, // 10 minutes to finish Google sign-in
  });
  return res;
}
