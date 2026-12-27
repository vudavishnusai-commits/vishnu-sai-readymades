import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare Products",
  description: "Side-by-side comparison of clothing specs, pricing, fabrics, and availability.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/compare" },
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
