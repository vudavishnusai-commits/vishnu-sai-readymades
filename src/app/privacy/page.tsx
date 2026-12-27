import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy practices for Vishnu Sai Readymades, Ongole.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-28 pb-20 space-y-6">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs text-[#f1d78a] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
      </Link>
      <div className="glass-panel rounded-3xl p-7 sm:p-10 space-y-5">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#d4af37]">
          <ShieldCheck className="h-4 w-4" /> Privacy Policy
        </div>
        <h1 className="font-display text-2xl sm:text-4xl text-[#faf7f0]">
          Your Privacy Matters
        </h1>
        <div className="space-y-4 text-sm leading-relaxed text-[#bdb5a5]">
          <p>
            Vishnu Sai Readymades (Ongole, Andhra Pradesh) uses this website strictly as a product
            catalogue and in-store WhatsApp enquiry platform. We do not collect payment card details
            or process online checkout transactions.
          </p>
          <p>
            Account authentication is handled through an established provider (Supabase Auth) with
            encrypted sessions, optional two-factor authentication, and automatic inactivity expiry.
            Your password is never stored in plain text or exposed to browser code.
          </p>
          <p>
            Wishlists, enquiry bags, and optional personalization preferences stay stored locally on
            your device unless you explicitly opt in to alerts or account syncing. Uploaded visual
            search photos are processed privately in memory and discarded immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
