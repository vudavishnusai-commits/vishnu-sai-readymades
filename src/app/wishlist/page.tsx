"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Heart,
  MessageCircle,
  Share2,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import { buildWishlistShareMessage, formatINR } from "@/lib/utils";
import type { Product } from "@/lib/types";

function WishlistContent() {
  const searchParams = useSearchParams();
  const sharedParam = searchParams?.get("shared") || "";
  const {
    wishlist,
    removeFromWishlist,
    toggleWishlist,
    isWishlisted,
    addToBag,
    settings,
    triggerWhatsApp,
    pushToast,
    hydrated,
  } = useStore();

  const [sharedProducts, setSharedProducts] = useState<Product[]>([]);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [alertTarget, setAlertTarget] = useState<{
    productId: number;
    name: string;
  } | null>(null);
  const [alertType, setAlertType] = useState<"back_in_stock" | "price_drop">("price_drop");
  const [alertContact, setAlertContact] = useState("");
  const [alertConsent, setAlertConsent] = useState(false);

  useEffect(() => {
    if (!sharedParam) {
      setSharedProducts([]);
      return;
    }
    const ids = sharedParam
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 24);
    if (ids.length === 0) {
      setSharedProducts([]);
      return;
    }
    fetch("/api/products?limit=48")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!Array.isArray(d?.products)) return;
        const map = new Map<number, Product>();
        for (const p of d.products as Product[]) map.set(p.id, p);
        setSharedProducts(ids.map((id) => map.get(id)).filter(Boolean) as Product[]);
      })
      .catch(() => {});
  }, [sharedParam]);

  useEffect(() => {
    if (!hydrated) return;
    fetch("/api/ai/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wishlistIds: wishlist.map((w) => w.productId),
        enabled: true,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.recommended) setSuggestions(d.recommended);
      })
      .catch(() => {});
  }, [hydrated, wishlist]);

  const submitAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTarget || !alertConsent) return;
    const res = await fetch("/api/wishlist-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: alertTarget.productId,
        product_name: alertTarget.name,
        alert_type: alertType,
        contact_hint: alertContact,
        consent_given: true,
      }),
    });
    if (res.ok) {
      pushToast(`Saved ${alertType === "price_drop" ? "price-drop" : "restock"} alert preference`, "emerald");
      setAlertTarget(null);
      setAlertContact("");
      setAlertConsent(false);
    } else {
      pushToast("Consent is required to register an alert", "rose");
    }
  };

  const moveToBag = (item: (typeof wishlist)[number]) => {
    const pseudoProduct: Product = {
      id: item.productId,
      slug: item.slug,
      name: item.name,
      category_slug: item.category_slug,
      price: item.price,
      original_price: item.original_price,
      description: "",
      fabric: "",
      fit: "",
      care_info: "",
      sizes: item.sizes,
      colors: item.colors,
      images: [item.image],
      stock_status: item.stock_status,
      stock_count: 10,
      is_new_arrival: false,
      is_trending: false,
      is_bestseller: false,
      is_featured_offer: false,
      model_preset: "shirt",
      inquiry_count: 0,
      wishlist_count: 0,
      views_count: 0,
      created_at: "",
      updated_at: "",
    };
    const sz = item.sizes[1] || item.sizes[0] || "M";
    const col = item.colors[0] || { name: "Obsidian Black", hex: "#111113" };
    addToBag({
      product: pseudoProduct,
      size: sz,
      color: col.name,
      colorHex: col.hex,
      quantity: 1,
      openDrawer: true,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#d4af37]/20 pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
            AI Smart Wishlist
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl text-gold-gradient">
            Your Wishlist
          </h1>
          <p className="mt-2 text-sm text-[#a8a194]">
            Saved favourites stay across refreshes. Opt into optional price-drop or restock alerts, share on WhatsApp, or explore AI-paired looks.
          </p>
        </div>

        {wishlist.length > 0 && (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const ids = wishlist.map((i) => i.productId).join(",");
                const url = `${window.location.origin}/wishlist?shared=${encodeURIComponent(ids)}`;
                try {
                  await navigator.clipboard.writeText(url);
                  pushToast("Shareable wishlist link copied!", "emerald");
                } catch {
                  pushToast("Could not copy link automatically.", "gold");
                }
              }}
              className="btn-outline-gold inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              Copy Share Link
            </button>
            <button
              type="button"
              onClick={() =>
                triggerWhatsApp({
                  title: `Share Wishlist (${wishlist.length} items)`,
                  message: buildWishlistShareMessage({
                    storeName: settings.store_name,
                    items: wishlist,
                  }),
                  enquiry: {
                    product_name: `Wishlist Share (${wishlist.length} items)`,
                    enquiry_type: "whatsapp_wishlist",
                    quantity: wishlist.length,
                    estimated_total: wishlist.reduce((s, i) => s + i.price, 0),
                  },
                })
              }
              className="btn-gold-shimmer inline-flex w-fit items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              Share All on WhatsApp
            </button>
          </div>
        )}
      </div>

      {/* Shared Wishlist Link Viewer */}
      {sharedProducts.length > 0 && (
        <section className="mb-14 rounded-3xl border border-[#d4af37]/38 bg-[#0e1424]/75 p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#d4af37]">
                Shared Showroom Selection
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl text-[#faf7f0]">
                {sharedProducts.length} Curated {sharedProducts.length === 1 ? "Style" : "Styles"} Shared With You
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                let added = 0;
                for (const p of sharedProducts) {
                  if (!isWishlisted(p.id)) {
                    toggleWishlist(p);
                    added += 1;
                  }
                }
                pushToast(
                  added > 0
                    ? `Saved ${added} shared ${added === 1 ? "item" : "items"} to your wishlist`
                    : "All shared items are already in your wishlist",
                  "emerald"
                );
              }}
              className="btn-gold-shimmer w-fit rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              Save All to My Wishlist
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {sharedProducts.map((p) => (
              <ProductCard key={`shared-${p.id}`} product={p} />
            ))}
          </div>
        </section>
      )}

      {!hydrated ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-[3/4] rounded-2xl skeleton-gold" />
          ))}
        </div>
      ) : wishlist.length === 0 ? (
        <div className="glass-panel mx-auto max-w-lg rounded-3xl p-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#141418] text-[#d4af37]">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl text-[#f4ecda]">Nothing saved yet</h2>
          <p className="mt-2 text-sm text-[#a5a095]">
            Tap the heart icon on any shirt, blazer, denim, or festive kurta to curate your personal lookbook here.
          </p>
          <Link
            href="/collections"
            className="btn-gold-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs uppercase tracking-[0.16em]"
          >
            Explore Collections <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {wishlist.map((item) => (
            <div
              key={item.productId}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#d4af37]/22 bg-[#111115]"
            >
              <Link
                href={`/products/${item.slug}`}
                className="relative aspect-[3/4] overflow-hidden"
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  quality={68}
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    removeFromWishlist(item.productId);
                  }}
                  aria-label="Remove from wishlist"
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/70 text-[#e8d9b5] hover:border-rose-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <Link
                  href={`/products/${item.slug}`}
                  className="line-clamp-1 font-display text-sm sm:text-base text-[#faf7f0] hover:text-[#f1d78a]"
                >
                  {item.name}
                </Link>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="font-semibold text-[#f1d78a]">{formatINR(item.price)}</span>
                  {item.original_price && item.original_price > item.price && (
                    <span className="text-xs text-[#8f897d] line-through">
                      {formatINR(item.original_price)}
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => moveToBag(item)}
                    className="btn-gold-shimmer flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" /> Move to Enquiry Bag
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        triggerWhatsApp({
                          title: `Enquire: ${item.name}`,
                          message: buildWishlistShareMessage({
                            storeName: settings.store_name,
                            items: [item],
                          }),
                          enquiry: {
                            product_id: item.productId,
                            product_name: item.name,
                            enquiry_type: "whatsapp_wishlist",
                            quantity: 1,
                            estimated_total: item.price,
                          },
                        })
                      }
                      className="btn-outline-gold flex items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-semibold uppercase cursor-pointer"
                    >
                      <MessageCircle className="h-3 w-3" /> WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAlertTarget({ productId: item.productId, name: item.name })
                      }
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/[0.03] py-2 text-[10px] text-[#e6d6aa] hover:border-[#d4af37]/60 cursor-pointer"
                    >
                      <Bell className="h-3 w-3 text-[#d4af37]" /> Alert
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI Similar & Matching Recommendations */}
      {suggestions.length > 0 && (
        <section className="mt-20">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] text-[#d4af37]">
                <Sparkles className="h-3.5 w-3.5" /> AI Smart Suggestions
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl text-[#faf7f0]">
                Similar &amp; Matching Styles
              </h2>
            </div>
            <Link
              href="/ai-studio?tab=outfit"
              className="text-xs uppercase tracking-[0.14em] text-[#f1d78a] hover:underline"
            >
              Build Outfit
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Consent-Based Alert Modal */}
      {alertTarget && (
        <div
          onClick={() => setAlertTarget(null)}
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={submitAlert}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-md rounded-3xl border-[#d4af37]/40 p-6 space-y-4"
          >
            <h3 className="font-display text-xl text-gold-gradient">Set Product Alert</h3>
            <p className="text-xs text-[#b4ab98]">
              Register a consent-based preference for <strong className="text-[#f4ecda]">{alertTarget.name}</strong>.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["price_drop", "back_in_stock"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAlertType(t)}
                  className={`rounded-xl border py-2.5 text-xs cursor-pointer ${
                    alertType === t
                      ? "border-[#f1d78a] bg-gold-metallic text-[#09090b] font-semibold"
                      : "border-white/15 bg-[#121216] text-[#d4cbb8]"
                  }`}
                >
                  {t === "price_drop" ? "Price Drop" : "Back in Stock"}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Optional WhatsApp or Email for showroom alert"
              value={alertContact}
              onChange={(e) => setAlertContact(e.target.value)}
              className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
            />
            <label className="flex items-start gap-2 text-xs text-[#e6d6aa] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={alertConsent}
                onChange={(e) => setAlertConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#d4af37]"
              />
              I consent to saving this alert request with Vishnu Sai Readymades.
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAlertTarget(null)}
                className="btn-outline-gold flex-1 rounded-xl py-2.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-gold-shimmer flex-1 rounded-xl py-2.5 text-xs uppercase cursor-pointer"
              >
                Save Alert
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function WishlistPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 pt-28 pb-20"><div className="h-64 rounded-3xl skeleton-gold" /></div>}>
      <WishlistContent />
    </Suspense>
  );
}
