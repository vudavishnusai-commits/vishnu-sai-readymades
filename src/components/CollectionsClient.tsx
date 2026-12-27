"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Clock,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Category, Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";
import { formatINR } from "@/lib/utils";

interface Facets {
  sizes: string[];
  colors: string[];
  fabrics: string[];
  minPrice: number;
  maxPrice: number;
}

export function CollectionsClient({
  categories,
  initialProducts,
  facets,
}: {
  categories: Category[];
  initialProducts: Product[];
  facets: Facets;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { recentSearches, addRecentSearch, clearRecentSearches } = useStore();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [size, setSize] = useState(searchParams.get("size") || "all");
  const [color, setColor] = useState(searchParams.get("color") || "all");
  const [fabric, setFabric] = useState(searchParams.get("fabric") || "all");
  const [stock, setStock] = useState(searchParams.get("stock") || "all");
  const [maxPrice, setMaxPrice] = useState(
    Number(searchParams.get("maxPrice")) || Math.max(facets.maxPrice, 10000)
  );
  const [newArrival, setNewArrival] = useState(searchParams.get("newArrival") === "true");
  const [trending, setTrending] = useState(searchParams.get("trending") === "true");
  const [discounted, setDiscounted] = useState(searchParams.get("discounted") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");

  // Sync URL params when navigating between category links
  useEffect(() => {
    setQ(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "all");
    setSize(searchParams.get("size") || "all");
    setColor(searchParams.get("color") || "all");
    setFabric(searchParams.get("fabric") || "all");
    setStock(searchParams.get("stock") || "all");
    setNewArrival(searchParams.get("newArrival") === "true");
    setTrending(searchParams.get("trending") === "true");
    setDiscounted(searchParams.get("discounted") === "true");
    setSort(searchParams.get("sort") || "featured");
  }, [searchParams]);

  const fetchFiltered = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category && category !== "all") params.set("category", category);
    if (size && size !== "all") params.set("size", size);
    if (color && color !== "all") params.set("color", color);
    if (fabric && fabric !== "all") params.set("fabric", fabric);
    if (stock && stock !== "all") params.set("stock", stock);
    if (maxPrice < Math.max(facets.maxPrice, 10000)) params.set("maxPrice", String(maxPrice));
    if (newArrival) params.set("newArrival", "true");
    if (trending) params.set("trending", "true");
    if (discounted) params.set("discounted", "true");
    if (sort && sort !== "featured") params.set("sort", sort);

    try {
      const res = await fetch(`/api/products?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } finally {
      setLoading(false);
    }
  }, [q, category, size, color, fabric, stock, maxPrice, newArrival, trending, discounted, sort, facets.maxPrice]);

  useEffect(() => {
    const t = setTimeout(fetchFiltered, 150);
    return () => clearTimeout(t);
  }, [fetchFiltered]);

  const resetFilters = () => {
    setQ("");
    setCategory("all");
    setSize("all");
    setColor("all");
    setFabric("all");
    setStock("all");
    setMaxPrice(Math.max(facets.maxPrice, 10000));
    setNewArrival(false);
    setTrending(false);
    setDiscounted(false);
    setSort("featured");
    router.replace("/collections", { scroll: false });
  };

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const activeFilterCount = [
    category !== "all",
    size !== "all",
    color !== "all",
    fabric !== "all",
    stock !== "all",
    maxPrice < Math.max(facets.maxPrice, 10000),
    newArrival,
    trending,
    discounted,
  ].filter(Boolean).length;

  const filterPanelContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm uppercase tracking-[0.16em] text-[#f1d78a]">
          <SlidersHorizontal className="h-4 w-4" /> Refine Collection
        </h3>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-[11px] text-[#b4ab98] hover:text-[#f1d78a] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {/* Category */}
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#b8ae98] mb-2">
          Category
        </label>
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors cursor-pointer ${
              category === "all"
                ? "bg-[#d4af37]/18 text-[#f1d78a] border border-[#d4af37]/45"
                : "text-[#cfc6b4] hover:bg-white/5 border border-transparent"
            }`}
          >
            <span>All Collections</span>
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors cursor-pointer ${
                category === c.slug
                  ? "bg-[#d4af37]/18 text-[#f1d78a] border border-[#d4af37]/45"
                  : "text-[#cfc6b4] hover:bg-white/5 border border-transparent"
              }`}
            >
              <span>{c.name}</span>
              <span className="text-[10px] text-[#8f897d]">{c.product_count ?? ""}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-[11px] uppercase tracking-[0.2em] text-[#b8ae98]">
            Max Price
          </label>
          <span className="text-xs font-semibold text-[#f1d78a]">
            Up to {formatINR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={1000}
          max={Math.max(facets.maxPrice, 10000)}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#d4af37] cursor-pointer"
        />
      </div>

      {/* Size */}
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#b8ae98] mb-2">
          Size
        </label>
        <div className="flex flex-wrap gap-1.5">
          {["all", ...facets.sizes].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSize(sz)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] border transition-colors cursor-pointer ${
                size === sz
                  ? "border-[#f1d78a] bg-[#d4af37]/20 text-[#f1d78a]"
                  : "border-white/12 bg-white/[0.03] text-[#c7beab] hover:border-[#d4af37]/50"
              }`}
            >
              {sz === "all" ? "All" : sz}
            </button>
          ))}
        </div>
      </div>

      {/* Colour */}
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#b8ae98] mb-2">
          Colour
        </label>
        <select
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-full rounded-xl border border-[#d4af37]/25 bg-[#111115] px-3 py-2.5 text-xs text-[#f8f5ee] focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">All Colours</option>
          {facets.colors.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Fabric */}
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#b8ae98] mb-2">
          Fabric
        </label>
        <select
          value={fabric}
          onChange={(e) => setFabric(e.target.value)}
          className="w-full rounded-xl border border-[#d4af37]/25 bg-[#111115] px-3 py-2.5 text-xs text-[#f8f5ee] focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">All Fabrics</option>
          {facets.fabrics.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      {/* Availability */}
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#b8ae98] mb-2">
          Availability
        </label>
        <select
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="w-full rounded-xl border border-[#d4af37]/25 bg-[#111115] px-3 py-2.5 text-xs text-[#f8f5ee] focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">Any Status</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Limited Pieces</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-white/10">
        {[
          { label: "New Arrivals Only", checked: newArrival, set: setNewArrival },
          { label: "Trending Collections", checked: trending, set: setTrending },
          { label: "Special Discounted Offers", checked: discounted, set: setDiscounted },
        ].map((item) => (
          <label key={item.label} className="flex items-center gap-2.5 text-xs text-[#d6cebe] cursor-pointer">
            <input
              type="checkbox"
              checked={item.checked}
              onChange={(e) => item.set(e.target.checked)}
              className="h-4 w-4 rounded accent-[#d4af37]"
            />
            {item.label}
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      {/* Page Header */}
      <div className="mb-8 border-b border-[#d4af37]/20 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
          Vishnu Sai Readymades • Catalog
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl text-gold-gradient">
          {activeCategoryObj ? activeCategoryObj.name : "All Collections"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#a8a194]">
          {activeCategoryObj?.description ||
            "Browse every luxury garment on display in our Ongole showroom. Save favourites or add pieces to your Enquiry Bag for instant WhatsApp confirmation."}
        </p>
      </div>

      {/* Smart Search Bar + Sort + Mobile Filter Button */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && q.trim()) addRecentSearch(q.trim());
            }}
            placeholder="Search shirts, kurtas, denim, fabrics..."
            className="w-full rounded-full border border-[#d4af37]/30 bg-[#121216] py-3 pl-11 pr-10 text-sm text-[#f8f5ee] placeholder:text-[#8f897d] focus:border-[#f1d78a] focus:outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9e988c] hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden btn-outline-gold inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
          >
            <Filter className="h-3.5 w-3.5" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-full border border-[#d4af37]/30 bg-[#121216] px-4 py-2.5 text-xs text-[#f1e9d8] focus:border-[#f1d78a] focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Enquired</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>
      </div>

      {/* Recent Searches Quick Chips */}
      {recentSearches.length > 0 && !q && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] text-[#9e988c]">
            <Clock className="h-3 w-3 text-[#d4af37]" /> Recent:
          </span>
          {recentSearches.slice(0, 5).map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQ(term)}
              className="rounded-full border border-white/12 bg-white/[0.03] px-3 py-1 text-[11px] text-[#d6cebe] hover:border-[#d4af37]/60 hover:text-[#f1d78a] cursor-pointer"
            >
              {term}
            </button>
          ))}
          <button
            type="button"
            onClick={clearRecentSearches}
            className="text-[10px] text-[#8f897d] hover:text-rose-400 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {/* Horizontal category quick pills */}
      <div className="mb-7 flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs uppercase tracking-[0.14em] transition-all cursor-pointer ${
            category === "all"
              ? "bg-gold-metallic text-[#09090b] font-semibold"
              : "border border-[#d4af37]/25 bg-[#121216] text-[#d4cbb8] hover:border-[#d4af37]/70"
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => setCategory(c.slug)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs uppercase tracking-[0.12em] transition-all cursor-pointer ${
              category === c.slug
                ? "bg-gold-metallic text-[#09090b] font-semibold"
                : "border border-[#d4af37]/25 bg-[#121216] text-[#d4cbb8] hover:border-[#d4af37]/70"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Main Grid with Desktop Sidebar */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="glass-panel sticky top-24 rounded-2xl p-5">
            {filterPanelContent}
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-[#a5a095]">
            <span>
              Showing <strong className="text-[#f1d78a]">{products.length}</strong>{" "}
              {products.length === 1 ? "style" : "styles"}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#f1d78a] underline underline-offset-4 cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="overflow-hidden rounded-2xl border border-white/10">
                  <div className="aspect-[3/4] skeleton-gold" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 w-1/3 rounded skeleton-gold" />
                    <div className="h-4 w-3/4 rounded skeleton-gold" />
                    <div className="h-4 w-1/2 rounded skeleton-gold" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center">
              <p className="font-display text-xl text-[#f4ecda]">
                No garments match your filters
              </p>
              <p className="mt-2 text-sm text-[#a5a095]">
                Try widening your price range, clearing search keywords, or browsing all categories.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-gold-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm lg:hidden flex justify-end animate-vsr-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-[86vw] max-w-sm flex-col border-l border-[#d4af37]/30 bg-[#0b0b0e] animate-vsr-drawer"
          >
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 p-4">
              <span className="font-display text-sm uppercase tracking-[0.16em] text-[#f1d78a]">
                Filter Styles
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#d4cbb8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterPanelContent}</div>
            <div className="border-t border-[#d4af37]/20 p-4">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn-gold-shimmer w-full rounded-xl py-3 text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                Show {products.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
