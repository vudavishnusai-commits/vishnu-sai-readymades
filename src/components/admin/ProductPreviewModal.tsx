"use client";

import { Eye, X } from "lucide-react";
import type { ProductColor, StockStatus } from "@/lib/types";
import { formatINR, getDiscountPercent, getStockMeta } from "@/lib/utils";

export function ProductPreviewModal({
  open,
  onClose,
  data,
}: {
  open: boolean;
  onClose: () => void;
  data: {
    name: string;
    category_slug: string;
    price: number;
    original_price: string | number;
    description: string;
    fabric: string;
    fit: string;
    sizesText: string;
    colors: ProductColor[];
    images: string[];
    stock_status: StockStatus;
    stock_count: number;
    is_new_arrival: boolean;
    is_trending: boolean;
  };
}) {
  if (!open) return null;

  const orig = data.original_price ? Number(data.original_price) : null;
  const discount = getDiscountPercent(Number(data.price) || 0, orig);
  const stock = getStockMeta(data.stock_status);
  const sizes = data.sizesText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-vsr-fade"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border-[#d4af37]/35 p-5 sm:p-6 space-y-5 animate-vsr-pop"
      >
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#f1d78a]">
            <Eye className="h-4 w-4" /> Storefront Preview
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-[#0f0f13]">
            {/* Preview may show unsaved URL or newly uploaded path */}
            <img
              src={data.images[0] || "/images/mens-shirts.jpg"}
              alt={data.name || "Product preview"}
              className="h-full w-full object-cover object-top"
            />
            <div className="absolute left-3 top-3 flex flex-col gap-1">
              {data.is_new_arrival && (
                <span className="rounded-full bg-[#09090b]/90 border border-[#d4af37]/50 px-2.5 py-0.5 text-[10px] text-[#f1d78a]">
                  New
                </span>
              )}
              {data.is_trending && (
                <span className="rounded-full bg-[#23190c]/95 border border-amber-400/40 px-2.5 py-0.5 text-[10px] text-amber-200">
                  Trending
                </span>
              )}
              {discount > 0 && (
                <span className="rounded-full bg-gold-metallic px-2.5 py-0.5 text-[10px] font-bold text-[#09090b]">
                  -{discount}%
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">
              {data.category_slug.replace(/-/g, " ")}
            </p>
            <h3 className="font-display text-2xl text-[#faf7f0]">
              {data.name || "Untitled Product"}
            </h3>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-2xl text-[#f1d78a]">
                {formatINR(Number(data.price) || 0)}
              </span>
              {orig && orig > (Number(data.price) || 0) && (
                <span className="text-sm text-[#8f897d] line-through">{formatINR(orig)}</span>
              )}
            </div>
            <p className="text-xs text-emerald-300">
              {stock.label} ({data.stock_count} pcs)
            </p>
            <p className="text-xs leading-relaxed text-[#c5bca8]">
              {data.description || "Add a product description to preview it here."}
            </p>
            <div className="pt-2 border-t border-white/10 text-xs text-[#b4ab98] space-y-1">
              <p>Fabric: <strong className="text-[#f4ecda]">{data.fabric}</strong></p>
              <p>Fit: <strong className="text-[#f4ecda]">{data.fit}</strong></p>
            </div>
            {sizes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {sizes.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg border border-[#d4af37]/25 px-2.5 py-1 text-[11px] text-[#f4ecda]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {data.colors.map((c) => (
                <span
                  key={c.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] text-[#e6d6aa]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
