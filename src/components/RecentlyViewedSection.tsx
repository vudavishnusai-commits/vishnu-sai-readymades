"use client";

import { useEffect, useState } from "react";
import { Clock, Trash2 } from "lucide-react";
import type { Product } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";

export function RecentlyViewedSection({ excludeId }: { excludeId?: number }) {
  const { viewedIds, hydrated, clearPersonalizationData } = useStore();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!hydrated || viewedIds.length === 0) {
      setProducts([]);
      return;
    }
    const ids = viewedIds.filter((id) => id !== excludeId).slice(0, 4);
    if (ids.length === 0) {
      setProducts([]);
      return;
    }
    fetch("/api/products?limit=48")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!Array.isArray(d?.products)) return;
        const map = new Map<number, Product>();
        for (const p of d.products as Product[]) map.set(p.id, p);
        const ordered = ids.map((id) => map.get(id)).filter(Boolean) as Product[];
        setProducts(ordered);
      })
      .catch(() => {});
  }, [hydrated, viewedIds, excludeId]);

  if (products.length === 0) return null;

  return (
    <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
            <Clock className="h-3.5 w-3.5" /> Your History
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl text-[#faf7f0]">
            Recently Viewed
          </h2>
        </div>
        <button
          type="button"
          onClick={clearPersonalizationData}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/12 px-3.5 py-1.5 text-[11px] text-[#9e988c] hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
        >
          <Trash2 className="h-3 w-3" /> Clear History
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
