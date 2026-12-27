import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center pt-20">
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#d4af37]">
        404 • Style Not Found
      </p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl text-gold-gradient">
        Page Unavailable
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#a8a194]">
        This piece or page may have moved to a new seasonal edit. Explore our latest collections in Ongole.
      </p>
      <Link
        href="/collections"
        className="btn-gold-shimmer mt-7 inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs uppercase tracking-[0.16em]"
      >
        Explore Collections <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
