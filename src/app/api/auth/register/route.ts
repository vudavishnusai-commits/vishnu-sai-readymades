import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/security";
import { verifySameOrigin } from "@/lib/authorization";
import {
  getRequestOrigin,
  isSupabaseAuthConfigured,
  supabaseGoTrue,
} from "@/lib/supabase-auth";
import { getPublicPolicyBySlug, recordPolicyAcceptance } from "@/lib/policies-db";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z.string().trim().email("Enter a valid email address.").max(160),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(200)
      .refine((v) => /[A-Z]/.test(v), "Include at least one uppercase letter.")
      .refine((v) => /[a-z]/.test(v), "Include at least one lowercase letter.")
      .refine((v) => /\d/.test(v), "Include at least one number.")
      .refine((v) => /[^A-Za-z0-9]/.test(v), "Include at least one special character."),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "Please accept the Terms and Privacy Policy." }),
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const ipCheck = rateLimit(`auth-register-ip:${ip}`, 8, 60 * 60_000);
  if (!ipCheck.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipCheck.retryAfterSec) } }
    );
  }

  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Live authentication provider is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable verified account registration.",
        unconfigured: true,
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your registration details." },
        { status: 400 }
      );
    }

    const [termsPolicy, privacyPolicy] = await Promise.all([
      getPublicPolicyBySlug("terms-and-conditions"),
      getPublicPolicyBySlug("privacy-policy"),
    ]);
    const acceptedAt = new Date().toISOString();

    const redirectTo = `${getRequestOrigin(req.headers, req.nextUrl.origin)}/api/auth/callback?next=/account`;
    const signupRes = await supabaseGoTrue<{ id?: string; user?: { id?: string } }>(
      `signup?redirect_to=${encodeURIComponent(redirectTo)}`,
      {
        method: "POST",
        body: {
          email: parsed.data.email.toLowerCase(),
          password: parsed.data.password,
          data: {
            full_name: parsed.data.fullName,
            terms_accepted_at: acceptedAt,
            terms_version: termsPolicy.version,
            privacy_version: privacyPolicy.version,
          },
        },
      }
    );

    if (!signupRes.ok) {
      if (signupRes.status === 429) {
        return NextResponse.json(
          { error: "Too many attempts. Please wait a moment and try again." },
          { status: 429 }
        );
      }
      // Generic message prevents revealing whether an account already exists
      return NextResponse.json({
        ok: true,
        verificationRequired: true,
        email: parsed.data.email.toLowerCase(),
        message:
          "If this email is eligible, a verification link has been sent to your inbox. Please verify your email to sign in.",
      });
    }

    const createdUserId = signupRes.data?.user?.id || signupRes.data?.id || null;
    await recordPolicyAcceptance({
      user_id: createdUserId,
      email: parsed.data.email.toLowerCase(),
      terms_version: termsPolicy.version,
      privacy_version: privacyPolicy.version,
      source: "registration",
    });

    return NextResponse.json({
      ok: true,
      verificationRequired: true,
      email: parsed.data.email.toLowerCase(),
      termsVersion: termsPolicy.version,
      privacyVersion: privacyPolicy.version,
      redirectTarget: redirectTo,
      message:
        "Account created! We sent a verification link to your email address. Please confirm it before signing in.",
    });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json(
      { error: "Could not complete registration. Please try again." },
      { status: 500 }
    );
  }
}
