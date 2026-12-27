import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("cancellation-policy");
}

export default async function CancellationPolicyPage() {
  return <PolicyPageShell slug="cancellation-policy" />;
}
