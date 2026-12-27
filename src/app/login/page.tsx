import { Suspense } from "react";
import type { Metadata } from "next";
import { getStoreSettings } from "@/lib/db";
import { isGoogleOAuthEnabled, isSupabaseAuthConfigured } from "@/lib/supabase-auth";
import { AuthExperience } from "@/components/AuthExperience";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in or create your Vishnu Sai Readymades account securely.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const [settings, googleEnabled] = await Promise.all([
    getStoreSettings(),
    isGoogleOAuthEnabled(),
  ]);
  const authConfigured = isSupabaseAuthConfigured();

  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#05070d]" />}>
      <AuthExperience
        initialMode="login"
        authConfigured={authConfigured}
        googleEnabled={googleEnabled}
        storeName={settings.store_name}
      />
    </Suspense>
  );
}
