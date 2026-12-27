import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Wishlist",
  description: "Saved styles and favourite garments at Vishnu Sai Readymades.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/wishlist" },
};

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
