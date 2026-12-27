import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("grievance-policy");
}

export default async function GrievancePolicyPage() {
  return <PolicyPageShell slug="grievance-policy" />;
}
