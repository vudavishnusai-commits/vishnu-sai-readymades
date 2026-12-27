"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles, Trash2, Wand2, ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";
import { RevealOnScroll, StaggerGrid, StaggerItem } from "./LuxuryMotion";

export function RecommendedSection() {
  const {
    viewedIds,
    wishlist,
    bag,
    personalizationEnabled,
    setPersonalizationEnabled,
    clearPersonalizationData,
    hydrated,
  } = useStore();

  const [data, setData] = useState<{
    recommended: Product[];
    completeYourLook: Product[];
    frequentlyEnquired: Product[];
  } | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!hydrated || !visible) return;
    fetch("/api/ai/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        viewedIds,
        wishlistIds: wishlist.map((w) => w.productId),
        bagIds: bag.map((b) => b.productId),
        enabled: personalizationEnabled,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {});
  }, [hydrated, visible, viewedIds, wishlist, bag, personalizationEnabled]);

  if (!data || data.recommended.length === 0) {
    return <section ref={sectionRef} className="min-h-[120px]" aria-hidden="true" />;
  }

  return (
    <section ref={sectionRef} className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-16">
      {/* Recommended for You */}
      <div>
        <RevealOnScroll className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
              <Sparkles className="h-3.5 w-3.5" />
              {personalizationEnabled ? "AI Curated for You" : "Popular Picks"}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl text-[#faf7f0]">
              {personalizationEnabled ? "Recommended For You" : "Showroom Favourites"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/28 bg-[#121216] px-3.5 py-1.5 text-[11px] text-[#e6d6aa] cursor-pointer">
              <input
                type="checkbox"
                checked={personalizationEnabled}
                onChange={(e) => setPersonalizationEnabled(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#d4af37]"
              />
              Personalization
            </label>
            <button
              type="button"
              onClick={clearPersonalizationData}
              className="inline-flex items-center gap-1 rounded-full border border-white/12 px-3 py-1.5 text-[11px] text-[#9e988c] hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
              title="Delete saved browsing & search history"
            >
              <Trash2 className="h-3 w-3" /> Clear Data
            </button>
            <Link
              href="/ai-studio"
              className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              <Wand2 className="h-3.5 w-3.5" /> AI Outfit Studio
            </Link>
          </div>
        </RevealOnScroll>

        <StaggerGrid className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {data.recommended.map((p) => (
            <StaggerItem key={p.id}>
              <ProductCard product={p} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>

      {/* Complete Your Look */}
      {data.completeYourLook.length > 0 && (
        <div>
          <RevealOnScroll className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
                Smart Pairing
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl text-[#faf7f0]">
                Complete Your Look
              </h2>
            </div>
            <Link
              href="/ai-studio?tab=outfit"
              className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.16em] text-[#f1d78a] hover:underline"
            >
              Build Custom Outfit <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </RevealOnScroll>
          <StaggerGrid className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {data.completeYourLook.map((p) => (
              <StaggerItem key={p.id}>
                <ProductCard product={p} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      )}
    </section>
  );
}
