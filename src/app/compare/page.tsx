"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Scale, Sparkles, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatINR, getDiscountPercent, getStockMeta } from "@/lib/utils";
import { buildComparisonSummary } from "@/lib/ai-engine-client";

export default function ComparePage() {
  const { compareList, toggleCompare, clearCompare } = useStore();
  const summary = buildComparisonSummary(compareList);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d4af37]/20 pb-6">
        <div>
          <Link
            href="/collections"
            className="inline-flex items-center gap-1.5 text-xs text-[#e6d6aa] hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Collections
          </Link>
          <h1 className="font-display text-3xl sm:text-5xl text-gold-gradient">
            AI Product Comparison
          </h1>
          <p className="mt-2 text-sm text-[#a8a194]">
            Factual side-by-side comparison generated strictly from live showroom product data.
          </p>
        </div>
        {compareList.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs uppercase tracking-[0.16em] text-[#9e988c] hover:text-rose-400 cursor-pointer w-fit"
          >
            Clear Comparison
          </button>
        )}
      </div>

      {compareList.length === 0 ? (
        <div className="glass-panel mx-auto max-w-lg rounded-3xl p-10 text-center">
          <Scale className="mx-auto h-10 w-10 text-[#d4af37] mb-4" />
          <h2 className="font-display text-2xl text-[#f4ecda]">No items to compare</h2>
          <p className="mt-2 text-sm text-[#a5a095]">
            Tap the compare icon on any product card (up to 3 styles) to inspect price, fabric, sizes, colours, and stock side by side.
          </p>
          <Link
            href="/collections"
            className="btn-gold-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs uppercase tracking-[0.16em]"
          >
            Browse Collections
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl border-[#d4af37]/35 p-5 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-[#d4af37] shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#d4af37]">
                Factual AI Summary
              </p>
              <p className="mt-1 text-sm text-[#eee6d6] leading-relaxed">{summary}</p>
            </div>
          </div>

          <div className="glass-panel overflow-x-auto rounded-3xl">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#d4af37]/20">
                  <th className="p-4 text-[11px] uppercase tracking-[0.18em] text-[#d4af37] w-40">
                    Attribute
                  </th>
                  {compareList.map((p) => (
                    <th key={p.id} className="p-4 align-top">
                      <div className="relative mb-3 h-48 w-36 overflow-hidden rounded-xl border border-white/10">
                        <Image
                          src={p.images[0] || "/images/mens-shirts.jpg"}
                          alt={p.name}
                          fill
                          sizes="144px"
                          quality={68}
                          className="object-cover object-top"
                        />
                        <button
                          type="button"
                          onClick={() => toggleCompare(p)}
                          className="absolute right-2 top-2 rounded-full bg-black/80 p-1.5 text-rose-300 cursor-pointer"
                          aria-label={`Remove ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <Link
                        href={`/products/${p.slug}`}
                        className="font-display text-base text-[#faf7f0] hover:text-[#f1d78a]"
                      >
                        {p.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-xs sm:text-sm text-[#d6cebe]">
                <tr>
                  <td className="p-4 text-[#b4ab98]">Price</td>
                  {compareList.map((p) => {
                    const disc = getDiscountPercent(p.price, p.original_price);
                    return (
                      <td key={p.id} className="p-4">
                        <span className="font-semibold text-[#f1d78a]">{formatINR(p.price)}</span>
                        {disc > 0 && (
                          <span className="ml-2 text-xs text-emerald-300">-{disc}%</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 text-[#b4ab98]">Fabric</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">{p.fabric}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-[#b4ab98]">Fit / Style</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">{p.fit}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-[#b4ab98]">Available Sizes</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">{p.sizes.join(", ")}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-[#b4ab98]">Colours</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {p.colors.map((c) => (
                          <span
                            key={c.name}
                            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-[11px]"
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: c.hex }}
                            />
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-[#b4ab98]">Stock Status</td>
                  {compareList.map((p) => {
                    const st = getStockMeta(p.stock_status);
                    return (
                      <td key={p.id} className="p-4">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                            st.tone === "emerald"
                              ? "border-emerald-400/35 text-emerald-300"
                              : st.tone === "amber"
                              ? "border-amber-400/35 text-amber-300"
                              : "border-rose-400/35 text-rose-300"
                          }`}
                        >
                          {st.label}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
