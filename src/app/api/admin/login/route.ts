import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createSession,
  deleteSession,
  getCurrentAdmin,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { getLocalAuthDb } from "@/lib/local-auth-db";
import { verifySameOrigin } from "@/lib/authorization";
import { getClientIp, rateLimit } from "@/lib/security";

const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(200),
});

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false, admin: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, admin });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request forbidden." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const ipLimit = rateLimit(`admin-login-ip:${ip}`, 10, 15 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const acctLimit = rateLimit(`admin-login-acct:${email}`, 8, 15 * 60_000);
    if (!acctLimit.allowed) {
      return NextResponse.json(
        { error: "Account temporarily locked due to repeated failed attempts." },
        { status: 429, headers: { "Retry-After": String(acctLimit.retryAfterSec) } }
      );
    }

    const db = getLocalAuthDb();
    if (!db) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const row = db
      .prepare("SELECT id, email, password_hash, name, role FROM admins WHERE LOWER(email) = ?")
      .get(email) as
      | { id: number; email: string; password_hash: string; name: string; role: string }
      | undefined;

    if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
      await new Promise((r) => setTimeout(r, 250));
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const { token, expiresAt } = createSession(row.id);
    const res = NextResponse.json({
      ok: true,
      admin: {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
      },
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      expires: new Date(expiresAt),
    });

    return res;
  } catch (err) {
    console.error("POST /api/admin/login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  deleteSession(token);
  const res = NextResponse.json({ ok: true });
  for (const name of [
    SESSION_COOKIE_NAME,
    "vsr_sb_access",
    "vsr_sb_refresh",
    "vsr_sb_remember",
    "vsr_sb_active",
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
