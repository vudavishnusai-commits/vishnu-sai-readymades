"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Scale, X, ArrowRight } from "lucide-react";
import { useStore } from "./StoreProvider";

export function CompareBar() {
  const pathname = usePathname();
  const { compareList, toggleCompare, clearCompare } = useStore();

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register") ||
    pathname === "/compare" ||
    compareList.length === 0
  ) {
    return null;
  }

  return (
    <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[45] w-[92vw] max-w-xl animate-vsr-rise">
      <div className="glass-panel flex items-center justify-between gap-3 rounded-2xl border-[#d4af37]/45 px-4 py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-2 min-w-0">
          <Scale className="h-4 w-4 text-[#d4af37] shrink-0" />
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {compareList.map((p) => (
              <div
                key={p.id}
                className="relative h-9 w-8 shrink-0 overflow-hidden rounded-md border border-[#d4af37]/35"
                title={p.name}
              >
                <Image
                  src={p.images[0] || "/images/mens-shirts.jpg"}
                  alt={p.name}
                  fill
                  sizes="32px"
                  quality={55}
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => toggleCompare(p)}
                  aria-label={`Remove ${p.name} from compare`}
                  className="absolute right-0 top-0 bg-black/80 text-white cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
          <span className="hidden sm:inline text-xs text-[#e6d6aa] whitespace-nowrap">
            {compareList.length}/3 selected
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="text-[11px] text-[#9e988c] hover:text-rose-300 cursor-pointer"
          >
            Clear
          </button>
          <Link
            href="/compare"
            className="btn-gold-shimmer inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.12em]"
          >
            Compare <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
