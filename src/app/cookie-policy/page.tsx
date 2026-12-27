import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("cookie-policy");
}

export default async function CookiePolicyPage() {
  return <PolicyPageShell slug="cookie-policy" />;
}
