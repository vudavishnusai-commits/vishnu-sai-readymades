import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service for Vishnu Sai Readymades catalogue and member accounts.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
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
          <FileText className="h-4 w-4" /> Terms of Service
        </div>
        <h1 className="font-display text-2xl sm:text-4xl text-[#faf7f0]">
          Terms of Use
        </h1>
        <div className="space-y-4 text-sm leading-relaxed text-[#bdb5a5]">
          <p>
            All garments, prices, and stock indicators displayed on Vishnu Sai Readymades are for
            catalogue browsing and WhatsApp/in-store enquiries. Final availability and fitting are
            confirmed directly by our Ongole showroom team.
          </p>
          <p>
            You are responsible for maintaining the confidentiality of your account credentials and
            enabling optional two-factor authentication where desired. Repeated unauthorized sign-in
            attempts may trigger temporary account protection lockouts.
          </p>
          <p>
            Administrator access is strictly restricted to authorized store personnel. Any attempt
            to access restricted endpoints or other accounts is prohibited.
          </p>
        </div>
      </div>
    </div>
  );
}
