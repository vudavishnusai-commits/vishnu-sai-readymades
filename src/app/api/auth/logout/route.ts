import { NextRequest, NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/authorization";
import { deleteSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_ACTIVITY_COOKIE,
  AUTH_OAUTH_VERIFIER_COOKIE,
  AUTH_REFRESH_COOKIE,
  AUTH_REMEMBER_COOKIE,
  isSupabaseAuthConfigured,
  supabaseGoTrue,
} from "@/lib/supabase-auth";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  // Terminate local SQLite admin session if present
  const localToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (localToken) {
    deleteSession(localToken);
  }

  // Terminate Supabase Auth session if present
  const accessToken = req.cookies.get(AUTH_ACCESS_COOKIE)?.value;
  if (accessToken && isSupabaseAuthConfigured()) {
    await supabaseGoTrue("logout", { method: "POST", accessToken });
  }

  const res = NextResponse.json({ ok: true });
  for (const name of [
    SESSION_COOKIE_NAME,
    AUTH_ACCESS_COOKIE,
    AUTH_REFRESH_COOKIE,
    AUTH_REMEMBER_COOKIE,
    AUTH_ACTIVITY_COOKIE,
    AUTH_OAUTH_VERIFIER_COOKIE,
  ]) {
    res.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  return res;
}
