import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("return-exchange-policy");
}

export default async function ReturnExchangePolicyPage() {
  return <PolicyPageShell slug="return-exchange-policy" />;
}
