import Link from "next/link";
import { WifiOff, ArrowRight } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center pt-20">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#121216] text-[#d4af37]">
        <WifiOff className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl text-gold-gradient">You&apos;re Offline</h1>
      <p className="mt-2 max-w-md text-sm text-[#a8a194]">
        Please reconnect to verify live showroom pricing, stock status, and WhatsApp availability at Vishnu Sai Readymades, Ongole.
      </p>
      <Link
        href="/"
        className="btn-gold-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.14em]"
      >
        Retry Home <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
