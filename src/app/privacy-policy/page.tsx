import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("privacy-policy");
}

export default async function PrivacyPolicyPage() {
  return <PolicyPageShell slug="privacy-policy" />;
}
