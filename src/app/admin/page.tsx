import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { getCurrentAdmin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/supabase-auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  // 1. Check pre-authorized server-side local admin session
  const localAdmin = await getCurrentAdmin();
  if (localAdmin && (localAdmin.role === "owner" || localAdmin.role === "manager")) {
    return <AdminDashboardClient initialAdmin={localAdmin} />;
  }

  // 2. Check Supabase Auth session & enforce DB-verified role strictly on the server
  const { member, expired } = await getAuthenticatedMember();
  if (!member) {
    // Logged-out visitor -> Login page
    redirect(expired ? "/login?status=expired" : "/login?next=/admin");
  }

  const isAuthorizedAdmin =
    member.role === "owner" || member.role === "manager" || member.role === "admin";

  if (!isAuthorizedAdmin) {
    // Authenticated regular user -> Access Denied (zero admin UI or data rendered)
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#070709] px-4 py-12">
        <div className="glass-panel w-full max-w-md rounded-3xl border-rose-400/30 p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/12 text-rose-300">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl text-[#faf7f0]">Access Denied</h1>
          <p className="text-sm text-[#a8a194] leading-relaxed">
            Your account does not have permission to view this page.
          </p>
          <Link
            href="/"
            className="btn-gold-shimmer inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.16em]"
          >
            <ArrowLeft className="h-4 w-4" /> Return to Homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      initialAdmin={{
        id: 0,
        email: member.email,
        name: member.fullName,
        role: member.role === "admin" ? "owner" : member.role,
      }}
    />
  );
}
