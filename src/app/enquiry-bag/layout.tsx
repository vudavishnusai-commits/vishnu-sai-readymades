import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Enquiry Bag",
  description: "Review your selected garments and send a WhatsApp availability enquiry.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/enquiry-bag" },
};

export default function EnquiryBagLayout({ children }: { children: React.ReactNode }) {
  return children;
}
