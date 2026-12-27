"use client";

import { memo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  Eye,
  Flame,
  Heart,
  MessageCircle,
  Scale,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import type { Product } from "@/lib/types";
import {
  buildProductEnquiryMessage,
  formatINR,
  getDiscountPercent,
  getLocalImageFallback,
  getStockMeta,
} from "@/lib/utils";
import { useStore } from "./StoreProvider";
import { TiltCard } from "./TiltCard";

export const ProductCard = memo(function ProductCard({ product }: { product: Product }) {
  const {
    isWishlisted,
    toggleWishlist,
    isCompared,
    toggleCompare,
    addToBag,
    settings,
    triggerWhatsApp,
  } = useStore();
  const [heartBurst, setHeartBurst] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const primaryImg = product.images[0] || "/images/mens-shirts.jpg";
  const [imgSrc, setImgSrc] = useState(primaryImg);

  const saved = isWishlisted(product.id);
  const compared = isCompared(product.id);
  const discount = getDiscountPercent(product.price, product.original_price);
  const stock = getStockMeta(product.stock_status);

  const defaultSize = product.sizes[1] || product.sizes[0] || "M";
  const defaultColor = product.colors[0] || { name: "Classic Black", hex: "#111113" };

  const handleQuickWhatsApp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const message = buildProductEnquiryMessage({
      storeName: settings.store_name,
      productName: product.name,
      price: product.price,
      size: defaultSize,
      color: defaultColor.name,
      quantity: 1,
      productUrl:
        typeof window !== "undefined"
          ? `${window.location.origin}/products/${product.slug}`
          : undefined,
    });
    triggerWhatsApp({
      title: `Enquire: ${product.name}`,
      message,
      enquiry: {
        product_id: product.id,
        product_name: product.name,
        enquiry_type: "whatsapp_product",
        selected_size: defaultSize,
        selected_color: defaultColor.name,
        quantity: 1,
        estimated_total: product.price,
      },
    });
  };

  const handleQuickBag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToBag({
      product,
      size: defaultSize,
      color: defaultColor.name,
      colorHex: defaultColor.hex,
      quantity: 1,
      openDrawer: true,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
    if (!saved) {
      setHeartBurst(true);
      window.setTimeout(() => setHeartBurst(false), 450);
    }
  };

  return (
    <TiltCard maxTilt={5} className="group h-full rounded-2xl">
      <article className="metallic-sweep relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#d4af37]/22 bg-gradient-to-b from-[#15151a] to-[#0b0b0e] shadow-[0_14px_34px_-18px_rgba(0,0,0,0.88)] transition-all duration-300 hover:border-[#f1d78a]/65 hover:shadow-[0_26px_60px_-18px_rgba(212,175,55,0.34)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-[#f1d78a]/50 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100" />

        <div className="relative aspect-[3/4] overflow-hidden bg-[#0e0e11]">
          <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
            <Image
              src={imgSrc}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              quality={68}
              className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-106"
              onError={() => {
                const fallback = getLocalImageFallback(imgSrc);
                if (imgSrc !== fallback) setImgSrc(fallback);
              }}
            />
          </Link>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0e]/85 via-transparent to-[#0b0b0e]/28" />

          <div className="absolute left-3 top-3 z-10 flex flex-col gap-1.5 depth-layer-sm">
            {product.is_new_arrival && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/60 bg-[#09090b]/92 px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f1d78a] sm:backdrop-blur-md">
                <Sparkles className="h-2.5 w-2.5" /> New
              </span>
            )}
            {product.is_trending && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-[#23190c]/95 px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-200 sm:backdrop-blur-md">
                <Flame className="h-2.5 w-2.5" /> Trending
              </span>
            )}
            {discount > 0 && (
              <span className="inline-flex w-fit rounded-full bg-gold-metallic px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#09090b] shadow-md">
                -{discount}%
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            className={`absolute right-2.5 top-2.5 sm:right-3 sm:top-3 z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border sm:backdrop-blur-md transition-all cursor-pointer depth-layer-sm active:scale-90 ${
              saved
                ? "border-[#f1d78a] bg-[#d4af37] text-[#09090b] shadow-[0_0_20px_-4px_rgba(241,215,138,0.8)]"
                : "border-white/20 bg-[#0a0a0d]/85 text-[#f1e9d8] hover:border-[#d4af37] hover:text-[#f1d78a]"
            } ${heartBurst ? "animate-heart-pop" : ""}`}
          >
            <Heart className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(product);
            }}
            aria-label={compared ? "Remove from comparison" : "Compare product"}
            title={compared ? "Remove from compare" : "Add to compare"}
            className={`absolute right-2.5 top-12 sm:right-3 sm:top-14 z-10 flex h-8 w-8 items-center justify-center rounded-full border sm:backdrop-blur-md transition-all cursor-pointer depth-layer-sm active:scale-90 ${
              compared
                ? "border-[#f1d78a] bg-[#d4af37]/95 text-[#09090b]"
                : "border-white/15 bg-[#0a0a0d]/85 text-[#e5dcc9] hover:border-[#d4af37] hover:text-[#f1d78a]"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>

          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                stock.tone === "emerald"
                  ? "border-emerald-400/35 bg-emerald-950/85 text-emerald-300"
                  : stock.tone === "amber"
                  ? "border-amber-400/35 bg-amber-950/85 text-amber-300"
                  : "border-rose-400/35 bg-rose-950/85 text-rose-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  stock.tone === "emerald"
                    ? "bg-emerald-400"
                    : stock.tone === "amber"
                    ? "bg-amber-400"
                    : "bg-rose-400"
                }`}
              />
              {stock.label}
            </span>

            <Link
              href={`/products/${product.slug}`}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/75 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-[#f4ecda] opacity-0 transition-all duration-300 group-hover:opacity-100 hover:border-[#d4af37]"
            >
              <Eye className="h-3 w-3" /> Details
            </Link>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4 depth-layer-sm">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#b4a78d]">
            {product.category_name || product.category_slug.replace(/-/g, " ")}
          </p>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 line-clamp-2 min-h-[2.35em] font-display text-[12.5px] sm:text-[15px] font-medium leading-snug tracking-[0.02em] text-[#faf7f0] hover:text-[#f1d78a] transition-colors"
          >
            {product.name}
          </Link>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5 sm:gap-2">
            <span className="text-[15px] sm:text-lg font-semibold text-[#f1d78a]">
              {formatINR(product.price)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-[11px] sm:text-xs text-[#8f897d] line-through">
                {formatINR(product.original_price)}
              </span>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between gap-1.5 text-[9.5px] sm:text-[10px] text-[#aca495]">
            <div className="flex items-center gap-1 overflow-hidden">
              {product.sizes.slice(0, 3).map((sz) => (
                <span
                  key={sz}
                  className="shrink-0 rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5"
                >
                  {sz}
                </span>
              ))}
              {product.sizes.length > 3 && (
                <span className="hidden sm:inline text-[#8f897d]">+{product.sizes.length - 3}</span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-[#d4af37]/45"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="mt-auto pt-3 flex flex-col gap-1.5 sm:grid sm:grid-cols-2 sm:gap-2">
            <button
              type="button"
              onClick={handleQuickBag}
              disabled={product.stock_status === "out_of_stock"}
              className="btn-outline-gold flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 sm:py-2.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] disabled:opacity-45 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span className="text-emerald-200">Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                  <span>Add Bag</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleQuickWhatsApp}
              className="btn-gold-shimmer flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 sm:py-2.5 text-[10px] sm:text-[11px] uppercase tracking-[0.08em] cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              <span>WhatsApp</span>
            </button>
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="mt-2 flex items-center justify-center gap-1 text-[10px] uppercase tracking-[0.16em] text-[#b9ae98] hover:text-[#f1d78a] transition-colors py-1"
          >
            View Details
          </Link>
        </div>
      </article>
    </TiltCard>
  );
});
