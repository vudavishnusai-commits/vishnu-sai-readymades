import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("terms-and-conditions");
}

export default async function TermsAndConditionsPage() {
  return <PolicyPageShell slug="terms-and-conditions" />;
}
