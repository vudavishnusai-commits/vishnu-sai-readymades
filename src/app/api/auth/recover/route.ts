import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/security";
import { verifySameOrigin } from "@/lib/authorization";
import {
  getRequestOrigin,
  isSupabaseAuthConfigured,
  supabaseGoTrue,
} from "@/lib/supabase-auth";

const recoverSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(160),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const ipCheck = rateLimit(`auth-recover-ip:${ip}`, 5, 15 * 60_000);
  if (!ipCheck.allowed) {
    return NextResponse.json(
      { error: "Too many password recovery requests. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(ipCheck.retryAfterSec) } }
    );
  }

  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Password recovery requires live Supabase Auth configuration (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY).",
        unconfigured: true,
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const redirectTo = `${getRequestOrigin(req.headers, req.nextUrl.origin)}/api/auth/callback?next=/account`;

    await supabaseGoTrue(
      `recover?redirect_to=${encodeURIComponent(redirectTo)}`,
      {
        method: "POST",
        body: { email },
      }
    );

    // Always return identical success copy so account existence is never leaked
    return NextResponse.json({
      ok: true,
      message:
        "If an account exists for that email address, we have sent a secure password recovery link.",
    });
  } catch (err) {
    console.error("POST /api/auth/recover error:", err);
    return NextResponse.json(
      { error: "Unable to send recovery email right now." },
      { status: 500 }
    );
  }
}
