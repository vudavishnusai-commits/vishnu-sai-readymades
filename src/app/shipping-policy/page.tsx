import { PolicyPageShell, generatePolicyMetadata } from "@/components/PolicyPageShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePolicyMetadata("shipping-policy");
}

export default async function ShippingPolicyPage() {
  return <PolicyPageShell slug="shipping-policy" />;
}
