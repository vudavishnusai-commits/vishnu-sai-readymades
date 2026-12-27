import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Visit Our Store | Location, Hours & Contact",
  description:
    "Visit Vishnu Sai Readymades in Ongole, Andhra Pradesh. View showroom address, opening hours, Google Maps directions, phone number, and WhatsApp enquiry.",
  alternates: {
    canonical: "/store",
  },
};

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
