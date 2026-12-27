import { Suspense } from "react";
import type { Metadata } from "next";
import { getStoreSettings } from "@/lib/db";
import { isGoogleOAuthEnabled, isSupabaseAuthConfigured } from "@/lib/supabase-auth";
import { AuthExperience } from "@/components/AuthExperience";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Register securely for a Vishnu Sai Readymades member account.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const [settings, googleEnabled] = await Promise.all([
    getStoreSettings(),
    isGoogleOAuthEnabled(),
  ]);
  const authConfigured = isSupabaseAuthConfigured();

  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#05070d]" />}>
      <AuthExperience
        initialMode="register"
        authConfigured={authConfigured}
        googleEnabled={googleEnabled}
        storeName={settings.store_name}
      />
    </Suspense>
  );
}
