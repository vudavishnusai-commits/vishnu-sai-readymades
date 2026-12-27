"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  X,
  ZoomIn,
} from "lucide-react";
import type { Product } from "@/lib/types";
import {
  buildProductEnquiryMessage,
  formatINR,
  getDiscountPercent,
  getStockMeta,
} from "@/lib/utils";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";
import { RecentlyViewedSection } from "./RecentlyViewedSection";
import { GoldAmbientCanvas } from "./GoldAmbientCanvas";
import { RevealOnScroll, StaggerGrid, StaggerItem } from "./LuxuryMotion";
import { SizeAdvisorModal } from "./SizeAdvisorModal";

const Product3DShowcase = dynamic(
  () => import("./Product3DShowcase").then((m) => m.Product3DShowcase),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center skeleton-gold text-xs uppercase tracking-[0.2em] text-[#d4af37]">
        Loading 3D Preview...
      </div>
    ),
  }
);

export function ProductDetailClient({
  product,
  similar,
}: {
  product: Product;
  similar: Product[];
}) {
  const {
    isWishlisted,
    toggleWishlist,
    isCompared,
    toggleCompare,
    trackProductView,
    addToBag,
    settings,
    triggerWhatsApp,
    perfProfile,
  } = useStore();

  const [activeImage, setActiveImage] = useState(0);
  const [viewMode, setViewMode] = useState<"gallery" | "3d">("gallery");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeAdvisorOpen, setSizeAdvisorOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState(
    product.sizes[1] || product.sizes[0] || "M"
  );
  const [selectedColor, setSelectedColor] = useState(
    product.colors[0] || { name: "Obsidian Black", hex: "#111113" }
  );
  const [quantity, setQuantity] = useState(1);
  const [addedPulse, setAddedPulse] = useState(false);
  const [heartPop, setHeartPop] = useState(false);
  const [pageOrigin, setPageOrigin] = useState("");
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setPageOrigin(window.location.origin);
  }, []);

  const images =
    product.images.length > 0 ? product.images.filter(Boolean) : ["/images/mens-shirts.jpg"];
  const discount = getDiscountPercent(product.price, product.original_price);
  const stock = getStockMeta(product.stock_status);
  const saved = isWishlisted(product.id);
  const compared = isCompared(product.id);

  useEffect(() => {
    fetch(`/api/products/${product.slug}`).catch(() => {});
    trackProductView(product.id, product.category_slug);
  }, [product.slug, product.id, product.category_slug, trackProductView]);

  const previewMessage = buildProductEnquiryMessage({
    storeName: settings.store_name,
    productName: product.name,
    price: product.price,
    size: selectedSize,
    color: selectedColor.name,
    quantity,
    productUrl: pageOrigin ? `${pageOrigin}/products/${product.slug}` : undefined,
  });

  const handleNext = () => setActiveImage((i) => (i + 1) % images.length);
  const handlePrev = () =>
    setActiveImage((i) => (i - 1 + images.length) % images.length);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 40) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  const handleAddToBag = () => {
    addToBag({
      product,
      size: selectedSize,
      color: selectedColor.name,
      colorHex: selectedColor.hex,
      quantity,
      openDrawer: true,
    });
    setAddedPulse(true);
    window.setTimeout(() => setAddedPulse(false), 1200);
  };

  const handleWishlist = () => {
    toggleWishlist(product);
    if (!saved) {
      setHeartPop(true);
      window.setTimeout(() => setHeartPop(false), 450);
    }
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-20 overflow-x-clip">
      {/* Subtle floating champagne ambient motes (desktop/laptop only to keep mobile 60 FPS) */}
      {perfProfile.quality !== "mobile" && !perfProfile.reducedMotion && (
        <div className="pointer-events-none fixed inset-0 -z-10 opacity-45">
          <GoldAmbientCanvas density="subtle" />
        </div>
      )}

      {/* Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#a5a095]">
        <Link
          href="/collections"
          className="inline-flex items-center gap-1.5 text-[#e6d6aa] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Collections
        </Link>
        <span>/</span>
        <Link
          href={`/collections?category=${product.category_slug}`}
          className="hover:text-[#f1d78a] transition-colors"
        >
          {product.category_name || product.category_slug.replace(/-/g, " ")}
        </Link>
        <span>/</span>
        <span className="text-[#cfc7b6] truncate max-w-[180px] sm:max-w-none">
          {product.name}
        </span>
      </div>

      {/* Main Split Showcase */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Animated Swipeable Gallery / 3D Turntable */}
        <div className="lg:col-span-6 space-y-3">
          {perfProfile.enable3D && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/28 bg-[#0e0e12]/80 p-1 backdrop-blur-md">
              {(["gallery", "3d"] as const).map((mode) => {
                const active = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      active
                        ? "bg-gold-metallic text-[#09090b]"
                        : "text-[#d4cbb8] hover:text-[#f1d78a]"
                    }`}
                  >
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {mode === "gallery" ? (
                        <>
                          <ImageIcon className="h-3.5 w-3.5" /> Photo Gallery
                        </>
                      ) : (
                        <>
                          <Box className="h-3.5 w-3.5" /> Interactive 3D
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div
            onTouchStart={viewMode === "gallery" ? onTouchStart : undefined}
            onTouchEnd={viewMode === "gallery" ? onTouchEnd : undefined}
            className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-[#d4af37]/32 bg-[#0d0d11] shadow-[0_24px_65px_-22px_rgba(212,175,55,0.25)]"
          >
            {viewMode === "3d" ? (
              <div key="mode-3d" className="h-full w-full animate-vsr-fade">
                <Product3DShowcase
                  preset={product.model_preset}
                  colorHex={selectedColor.hex}
                  fallbackImage={images[0]}
                />
              </div>
            ) : (
              <div key={`img-${activeImage}`} className="relative h-full w-full animate-vsr-fade">
                <Image
                  src={images[activeImage]}
                  alt={`${product.name} — angle ${activeImage + 1}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  quality={80}
                  onClick={() => setZoomOpen(true)}
                  className="object-cover object-top cursor-zoom-in transition-transform duration-700 hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
            )}

            {viewMode === "gallery" && (
              <>
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom image"
                  className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/45 bg-black/65 text-[#f1d78a] backdrop-blur-md hover:bg-[#d4af37] hover:text-[#09090b] active:scale-90 transition-all cursor-pointer"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md hover:border-[#d4af37] active:scale-90 transition-transform cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md hover:border-[#d4af37] active:scale-90 transition-transform cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      aria-label={`View image ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        i === activeImage ? "w-7 bg-[#f1d78a]" : "w-2 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5">
              {images.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => {
                    setViewMode("gallery");
                    setActiveImage(i);
                  }}
                  className={`relative aspect-[3/4] overflow-hidden rounded-xl border transition-all active:scale-95 cursor-pointer ${
                    viewMode === "gallery" && i === activeImage
                      ? "border-[#f1d78a] ring-1 ring-[#d4af37] shadow-[0_0_18px_-4px_rgba(212,175,55,0.5)]"
                      : "border-white/10 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${product.name} thumbnail ${i + 1}`}
                    fill
                    sizes="25vw"
                    quality={60}
                    className="object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info & WhatsApp Configurator */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {product.is_new_arrival && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/55 bg-[#d4af37]/12 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f1d78a]">
                  <Sparkles className="h-3 w-3" /> New Arrival
                </span>
              )}
              {product.is_trending && (
                <span className="rounded-full border border-amber-400/40 bg-amber-950/60 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200">
                  Trending
                </span>
              )}
              <span
                className={`rounded-full border px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  stock.tone === "emerald"
                    ? "border-emerald-400/40 bg-emerald-950/60 text-emerald-300"
                    : stock.tone === "amber"
                    ? "border-amber-400/40 bg-amber-950/60 text-amber-300"
                    : "border-rose-400/40 bg-rose-950/60 text-rose-300"
                }`}
              >
                {stock.label} {product.stock_count > 0 ? `(${product.stock_count} pcs)` : ""}
              </span>
            </div>

            <p className="text-[11px] uppercase tracking-[0.22em] text-[#d4af37]">
              {product.category_name || product.category_slug.replace(/-/g, " ")}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-4xl font-medium tracking-[0.04em] text-[#faf7f0]">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-semibold text-gold-animated">
                {formatINR(product.price)}
              </span>
              {product.original_price && product.original_price > product.price && (
                <>
                  <span className="text-lg text-[#8f897d] line-through">
                    {formatINR(product.original_price)}
                  </span>
                  <span className="rounded-full bg-gold-metallic px-2.5 py-0.5 text-xs font-bold text-[#09090b]">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-[#9e988c]">
              In-store showroom price (Inclusive of taxes) • No online checkout required
            </p>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-[#cfc6b4]">
            {product.description}
          </p>

          {/* Animated Sliding Size Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4af37]">
                Select Size: <span className="text-[#faf7f0]">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeAdvisorOpen(true)}
                className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f1d78a] hover:bg-[#d4af37]/20 cursor-pointer"
              >
                <Ruler className="h-3 w-3" /> AI Size Advisor
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((sz) => {
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`relative min-w-[54px] rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer touch-press ${
                      active
                        ? "border-transparent bg-gold-metallic text-[#09090b] shadow-[0_0_22px_-5px_rgba(212,175,55,0.75)]"
                        : "border-[#d4af37]/25 bg-[#121216] text-[#e5dcc9] hover:border-[#d4af37]/70"
                    }`}
                  >
                    <span className="relative z-10">{sz}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Colour Selector */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4af37] mb-2.5">
              Select Colour: <span className="text-[#faf7f0]">{selectedColor.name}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((c) => {
                const active = selectedColor.name === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`relative inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition-all active:scale-95 cursor-pointer ${
                      active
                        ? "border-[#f1d78a] bg-[#d4af37]/16 text-[#f1d78a] shadow-[0_0_20px_-6px_rgba(212,175,55,0.55)]"
                        : "border-white/15 bg-[#121216] text-[#cfc6b4] hover:border-[#d4af37]/50"
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-white/30 transition-transform"
                      style={{
                        backgroundColor: c.hex,
                        transform: active ? "scale(1.12)" : "scale(1)",
                      }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Quantity Stepper */}
          <div className="flex items-center gap-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4af37]">
              Quantity
            </p>
            <div className="inline-flex items-center rounded-xl border border-[#d4af37]/35 bg-[#111115]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center text-[#f1d78a] hover:bg-[#d4af37]/12 active:scale-90 transition-transform cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[38px] text-center text-sm font-semibold text-[#faf7f0]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="flex h-10 w-10 items-center justify-center text-[#f1d78a] hover:bg-[#d4af37]/12 active:scale-90 transition-transform cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {quantity > 1 && (
              <span className="text-xs text-[#c7beab] animate-vsr-fade">
                Est. Total:{" "}
                <strong className="text-[#f1d78a]">
                  {formatINR(product.price * quantity)}
                </strong>
              </span>
            )}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                triggerWhatsApp({
                  title: `Enquire: ${product.name}`,
                  message: previewMessage,
                  enquiry: {
                    product_id: product.id,
                    product_name: product.name,
                    enquiry_type: "whatsapp_product",
                    selected_size: selectedSize,
                    selected_color: selectedColor.name,
                    quantity,
                    estimated_total: product.price * quantity,
                  },
                })
              }
              className="btn-gold-shimmer btn-gold-auto-sheen flex flex-1 items-center justify-center gap-2 rounded-xl py-4 px-5 text-xs uppercase tracking-[0.16em] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              Enquire on WhatsApp
            </button>

            <button
              type="button"
              disabled={product.stock_status === "out_of_stock"}
              onClick={handleAddToBag}
              className="btn-outline-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-4 px-5 text-xs font-semibold uppercase tracking-[0.16em] disabled:opacity-45 active:scale-[0.98] transition-transform cursor-pointer"
            >
              {addedPulse ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" />
                  <span className="text-emerald-200">Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  Add to Enquiry Bag
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              className={`relative flex h-14 sm:h-auto sm:w-14 items-center justify-center rounded-xl border transition-all active:scale-90 cursor-pointer ${
                saved
                  ? "border-[#f1d78a] bg-[#d4af37] text-[#09090b] shadow-[0_0_24px_-4px_rgba(241,215,138,0.75)]"
                  : "border-[#d4af37]/30 bg-[#121216] text-[#f1d78a] hover:border-[#f1d78a]"
              } ${heartPop ? "animate-heart-pop" : ""}`}
            >
              <Heart className="h-5 w-5" fill={saved ? "currentColor" : "none"} />
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product)}
              aria-label={compared ? "Remove from compare" : "Compare product"}
              className={`flex h-14 sm:h-auto sm:w-14 items-center justify-center rounded-xl border transition-all active:scale-90 cursor-pointer ${
                compared
                  ? "border-[#f1d78a] bg-[#d4af37]/20 text-[#f1d78a]"
                  : "border-[#d4af37]/25 bg-[#121216] text-[#c7beab] hover:border-[#d4af37]"
              }`}
              title="Compare Product"
            >
              <Scale className="h-5 w-5" />
            </button>
          </div>

          {/* Fabric & Care Details */}
          <RevealOnScroll delay={0.05}>
            <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Fabric</p>
                <p className="mt-1 text-sm text-[#f4ecda]">{product.fabric}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Fit Profile</p>
                <p className="mt-1 text-sm text-[#f4ecda]">{product.fit}</p>
              </div>
              <div className="sm:col-span-2 pt-3 border-t border-white/10">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">
                  Garment Care
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#c7beab]">{product.care_info}</p>
              </div>
            </div>
          </RevealOnScroll>

          {/* Auto-generated WhatsApp message preview */}
          <RevealOnScroll delay={0.1}>
            <div className="rounded-2xl border border-[#d4af37]/22 bg-[#0d0d11]/90 p-4 backdrop-blur-md">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d4af37] mb-2">
                Live WhatsApp Enquiry Preview
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#bdb5a5]">
                {previewMessage}
              </pre>
            </div>
          </RevealOnScroll>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#a5a095]">
            <span className="inline-flex items-center gap-1.5">
              <Store className="h-4 w-4 text-[#d4af37]" /> Available for trial in Ongole
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#d4af37]" /> No online payment needed
            </span>
          </div>
        </div>
      </div>

      {/* Similar Products */}
      {similar.length > 0 && (
        <section className="mt-20">
          <RevealOnScroll className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#d4af37]">
                Complete The Look
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl text-[#faf7f0]">
                Similar Products
              </h2>
            </div>
            <Link
              href={`/collections?category=${product.category_slug}`}
              className="text-xs uppercase tracking-[0.16em] text-[#f1d78a] hover:underline"
            >
              View More
            </Link>
          </RevealOnScroll>
          <StaggerGrid className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {similar.map((item) => (
              <StaggerItem key={item.id}>
                <ProductCard product={item} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      )}

      {/* Recently Viewed Products */}
      <RecentlyViewedSection excludeId={product.id} />

      {/* Animated Fullscreen Zoom Modal */}
      <SizeAdvisorModal
        open={sizeAdvisorOpen}
        onClose={() => setSizeAdvisorOpen(false)}
        availableSizes={product.sizes}
        categorySlug={product.category_slug}
        onApplySize={(sz) => setSelectedSize(sz)}
      />

      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md animate-vsr-fade"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-[#d4af37]/50 bg-black/70 text-[#f1d78a] cursor-pointer"
            aria-label="Close zoom"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={images[activeImage]}
            alt={product.name}
            className="max-h-[90vh] max-w-full rounded-2xl object-contain animate-vsr-pop"
          />
        </div>
      )}
    </div>
  );
}
