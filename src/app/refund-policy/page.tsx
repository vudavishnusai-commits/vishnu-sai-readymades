import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("refund-policy");
}

export default async function RefundPolicyPage() {
  return <PolicyPageShell slug="refund-policy" />;
}
