import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAuthenticatedMember } from "@/lib/supabase-auth";
import { AccountDashboardClient } from "@/components/AccountDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your Vishnu Sai Readymades account and security preferences.",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const { member, expired } = await getAuthenticatedMember();

  if (!member) {
    redirect(expired ? "/login?status=expired" : "/login?next=/account");
  }

  return <AccountDashboardClient member={member} />;
}
