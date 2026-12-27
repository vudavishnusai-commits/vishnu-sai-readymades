import { NextRequest, NextResponse } from "next/server";

const AUTH_ACCESS_COOKIE = "vsr_sb_access";
const AUTH_REFRESH_COOKIE = "vsr_sb_refresh";
const AUTH_REMEMBER_COOKIE = "vsr_sb_remember";
const AUTH_ACTIVITY_COOKIE = "vsr_sb_active";
const INACTIVITY_TTL_MS = 30 * 60 * 1000;
const REMEMBER_TTL_SEC = 60 * 60 * 24 * 7;
const SHORT_SESSION_TTL_SEC = 60 * 60 * 12;

function isTokenExpiringSoon(jwt: string | undefined): boolean {
  if (!jwt) return true;
  try {
    const part = jwt.split(".")[1];
    if (!part) return true;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (!payload.exp) return true;
    // Refresh if expiring within the next 2 minutes
    return payload.exp * 1000 - Date.now() < 2 * 60 * 1000;
  } catch {
    return true;
  }
}

function isRequestHttps(req: NextRequest): boolean {
  const fwd = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (fwd) return fwd === "https";
  return req.nextUrl.protocol === "https:";
}

/**
 * Lightweight session-refresh middleware scoped strictly to account, admin, and auth routes.
 * Zero network overhead on public storefront browsing (/, /collections, /products/*).
 */
export async function middleware(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !anonKey) return NextResponse.next();

  const refreshToken = req.cookies.get(AUTH_REFRESH_COOKIE)?.value;
  if (!refreshToken) return NextResponse.next();

  const accessToken = req.cookies.get(AUTH_ACCESS_COOKIE)?.value;
  const remembered = req.cookies.get(AUTH_REMEMBER_COOKIE)?.value === "1";
  const lastActiveRaw = req.cookies.get(AUTH_ACTIVITY_COOKIE)?.value;
  const isHttps = isRequestHttps(req);
  const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: isHttps, path: "/" };

  // Enforce automatic inactivity timeout for non-remembered sessions
  if (!remembered && lastActiveRaw) {
    const lastActive = Number(lastActiveRaw);
    if (Number.isFinite(lastActive) && Date.now() - lastActive > INACTIVITY_TTL_MS) {
      const res = NextResponse.next();
      for (const name of [
        AUTH_ACCESS_COOKIE,
        AUTH_REFRESH_COOKIE,
        AUTH_REMEMBER_COOKIE,
        AUTH_ACTIVITY_COOKIE,
      ]) {
        res.cookies.set(name, "", { ...cookieBase, maxAge: 0 });
      }
      return res;
    }
  }

  const maxAge = remembered ? REMEMBER_TTL_SEC : SHORT_SESSION_TTL_SEC;

  // If access token is still fresh, simply slide the inactivity cookie forward
  if (!isTokenExpiringSoon(accessToken)) {
    const res = NextResponse.next();
    res.cookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()), {
      ...cookieBase,
      maxAge,
    });
    return res;
  }

  // Silently refresh expired/expiring access token using Supabase GoTrue refresh_token
  try {
    const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });

    if (!tokenRes.ok) {
      // Clear stale cookies so the user gets a clean login screen (never a redirect loop)
      const res = NextResponse.next();
      for (const name of [
        AUTH_ACCESS_COOKIE,
        AUTH_REFRESH_COOKIE,
        AUTH_REMEMBER_COOKIE,
        AUTH_ACTIVITY_COOKIE,
      ]) {
        res.cookies.set(name, "", { ...cookieBase, maxAge: 0 });
      }
      return res;
    }

    const data = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (!data.access_token) return NextResponse.next();

    const nextRefresh = data.refresh_token || refreshToken;
    const requestHeaders = new Headers(req.headers);
    const updatedCookies = new Map<string, string>();
    for (const c of req.cookies.getAll()) {
      updatedCookies.set(c.name, c.value);
    }
    updatedCookies.set(AUTH_ACCESS_COOKIE, data.access_token);
    updatedCookies.set(AUTH_REFRESH_COOKIE, nextRefresh);
    updatedCookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()));
    requestHeaders.set(
      "cookie",
      Array.from(updatedCookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ")
    );

    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.cookies.set(AUTH_ACCESS_COOKIE, data.access_token, {
      ...cookieBase,
      maxAge: Math.min(data.expires_in || 3600, maxAge),
    });
    res.cookies.set(AUTH_REFRESH_COOKIE, nextRefresh, {
      ...cookieBase,
      maxAge,
    });
    res.cookies.set(AUTH_ACTIVITY_COOKIE, String(Date.now()), {
      ...cookieBase,
      maxAge,
    });
    return res;
  } catch {
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    "/",
    "/account/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/api/admin/:path*",
    "/api/auth/session",
  ],
};
