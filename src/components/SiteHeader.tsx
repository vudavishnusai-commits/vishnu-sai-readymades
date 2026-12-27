"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "./StoreProvider";
import type { Product } from "@/lib/types";
import { formatINR } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/collections", label: "Collections", hasDropdown: true },
  { href: "/ai-studio", label: "AI Studio" },
  { href: "/collections?category=new-arrivals", label: "New Arrivals" },
  { href: "/collections?category=traditional-wear", label: "Traditional" },
  { href: "/store", label: "Visit Store" },
];

const DROPDOWN_CATEGORIES = [
  { label: "Men's Shirts", slug: "mens-shirts", note: "Satin & Silk Cotton" },
  { label: "T-Shirts", slug: "t-shirts", note: "Heavyweight Knits" },
  { label: "Jeans", slug: "jeans", note: "Dark Selvedge Denim" },
  { label: "Trousers", slug: "trousers", note: "Pleated Formal" },
  { label: "Cargo Pants", slug: "cargo-pants", note: "Architectural Utility" },
  { label: "Hoodies", slug: "hoodies", note: "Structured Fleece" },
  { label: "Jackets & Blazers", slug: "jackets", note: "Evening Tailoring" },
  { label: "Traditional Wear", slug: "traditional-wear", note: "Kurtas & Nehru Sets" },
  { label: "Kids' Wear", slug: "kids-wear", note: "Festive Junior Edit" },
  { label: "Special Offers", slug: "special-offers", note: "In-Store Bundles" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    wishlist,
    bagCount,
    setBagDrawerOpen,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  } = useStore();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [memberInfo, setMemberInfo] = useState<{
    fullName: string;
    email: string;
    avatarUrl: string | null;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownTimer = useRef<number | null>(null);

  const isStandalone =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (isStandalone) return;
    let cancelled = false;
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.authenticated && data.user) {
          setMemberInfo({
            fullName: data.user.fullName || "Member",
            email: data.user.email || "",
            avatarUrl: data.user.avatarUrl || null,
          });
        } else {
          setMemberInfo(null);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isStandalone, pathname]);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(t);
  }, [searchOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!searchOpen || trimmed.length < 1) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    setLoadingSuggestions(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.products || []);
        }
      } catch {
        // Ignore aborts
      } finally {
        setLoadingSuggestions(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, searchOpen]);

  if (isStandalone) return null;

  const submitSearch = (e?: React.FormEvent, explicitTerm?: string) => {
    e?.preventDefault();
    const term = (explicitTerm ?? query).trim();
    if (!term) return;
    addRecentSearch(term);
    setSearchOpen(false);
    setQuery("");
    router.push(`/collections?q=${encodeURIComponent(term)}`);
  };

  const openDropdown = () => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current);
    setDropdownOpen(true);
  };
  const closeDropdown = () => {
    dropdownTimer.current = window.setTimeout(() => setDropdownOpen(false), 140);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 z-40 transition-all duration-300 ${
          scrolled ? "top-2 sm:top-3 px-2 sm:px-4" : "top-0 px-0"
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-3 transition-all duration-300 ${
            scrolled
              ? "rounded-2xl border border-[#d4af37]/28 bg-[#09090d]/84 px-2.5 sm:px-4 py-2 sm:py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.72),0_0_24px_-10px_rgba(212,175,55,0.28)] backdrop-blur-2xl"
              : "bg-gradient-to-b from-[#070707]/90 via-[#070707]/52 to-transparent px-3 py-3 sm:px-6 lg:px-8"
          }`}
        >
          <Link href="/" className="shrink-0">
            <BrandLogo idSuffix="hdr" />
            <span className="sr-only">Home</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href.split("?")[0] && !item.href.includes("?");

              if (item.hasDropdown) {
                return (
                  <div
                    key={item.href}
                    className="relative"
                    onMouseEnter={openDropdown}
                    onMouseLeave={closeDropdown}
                  >
                    <Link
                      href={item.href}
                      className={`relative inline-flex items-center gap-1 whitespace-nowrap text-[11px] xl:text-[12px] font-medium uppercase tracking-[0.12em] xl:tracking-[0.16em] transition-colors ${
                        active ? "text-[#f1d78a]" : "text-[#d5cebf] hover:text-[#f1d78a]"
                      }`}
                    >
                      {item.label}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          dropdownOpen ? "rotate-180 text-[#f1d78a]" : ""
                        }`}
                      />
                      {active && (
                        <span className="absolute -bottom-2 left-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-gold-metallic" />
                      )}
                    </Link>

                    {dropdownOpen && (
                      <div className="glass-panel absolute left-1/2 top-full mt-4 w-[480px] -translate-x-1/2 rounded-2xl border-[#d4af37]/32 p-4 shadow-[0_28px_70px_rgba(0,0,0,0.85)] animate-vsr-pop">
                        <div className="mb-3 flex items-center justify-between border-b border-[#d4af37]/16 pb-2.5">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#d4af37]">
                            Curated Departments
                          </span>
                          <Link
                            href="/collections"
                            className="inline-flex items-center gap-1 text-[11px] text-[#f1d78a] hover:underline"
                          >
                            View All <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {DROPDOWN_CATEGORIES.map((c) => (
                            <Link
                              key={c.slug}
                              href={`/collections?category=${c.slug}`}
                              className="group/item rounded-xl border border-transparent px-3 py-2 transition-all hover:border-[#d4af37]/30 hover:bg-[#d4af37]/10"
                            >
                              <p className="text-xs font-medium text-[#f4ecda] group-hover/item:text-[#f1d78a]">
                                {c.label}
                              </p>
                              <p className="text-[10px] text-[#9b9487]">{c.note}</p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative whitespace-nowrap text-[11px] xl:text-[12px] font-medium uppercase tracking-[0.12em] xl:tracking-[0.16em] transition-colors ${
                    active ? "text-[#f1d78a]" : "text-[#d5cebf] hover:text-[#f1d78a]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute -bottom-2 left-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-gold-metallic" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#d4af37]/25 bg-[#121216]/75 text-[#e8d39f] hover:border-[#d4af37]/75 hover:bg-[#d4af37]/12 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              aria-label="Search clothing catalog"
            >
              <Search className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px] transition-transform duration-200 group-hover:rotate-12" />
            </button>

            {/* Hide duplicate Wishlist icon on ultra-narrow <420px phones (always accessible in bottom nav) */}
            <Link
              href="/wishlist"
              className="relative hidden min-[420px]:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#d4af37]/25 bg-[#121216]/75 text-[#e8d39f] hover:border-[#d4af37]/75 hover:bg-[#d4af37]/12 transition-all hover:scale-105"
              aria-label="Wishlist"
            >
              <Heart className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-gold-metallic px-1 text-[10px] font-bold text-[#09090b] animate-vsr-pop">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setBagDrawerOpen(true)}
              className="relative flex h-9 sm:h-10 items-center gap-1.5 sm:gap-2 rounded-full border border-[#d4af37]/38 bg-[#141418]/85 px-2.5 sm:px-3 text-[#f1d78a] hover:border-[#f1d78a]/85 hover:bg-[#d4af37]/14 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              aria-label="Open Enquiry Bag"
            >
              <ShoppingBag className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
              <span className="hidden sm:inline text-xs font-medium tracking-[0.12em] uppercase">
                Bag
              </span>
              {bagCount > 0 && (
                <span className="flex h-4.5 min-w-[18px] sm:h-5 sm:min-w-[20px] items-center justify-center rounded-full bg-gold-metallic px-1 text-[10px] font-bold text-[#09090b] animate-vsr-pop">
                  {bagCount}
                </span>
              )}
            </button>

            <Link
              href={memberInfo ? "/account" : "/login"}
              className="hidden min-[380px]:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center overflow-hidden rounded-full border border-[#d4af37]/35 bg-[#121216]/75 text-[#e8d39f] hover:border-[#d4af37]/85 hover:bg-[#d4af37]/12 transition-all hover:scale-105"
              title={memberInfo ? `${memberInfo.fullName} (${memberInfo.email})` : "Sign In / Account"}
              aria-label={memberInfo ? `Account: ${memberInfo.fullName}` : "Sign In or Account"}
            >
              {memberInfo?.avatarUrl ? (
                <img
                  src={memberInfo.avatarUrl}
                  alt={memberInfo.fullName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : memberInfo ? (
                <span className="font-display text-xs font-semibold text-[#f1d78a]">
                  {(memberInfo.fullName[0] || "M").toUpperCase()}
                </span>
              ) : (
                <User className="h-[17px] w-[17px]" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex lg:hidden h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#d4af37]/25 bg-[#121216]/75 text-[#e8d39f] hover:border-[#d4af37]/70 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </header>

      {/* Instant Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md p-4 pt-16 sm:pt-24 flex justify-center items-start animate-vsr-fade"
          onClick={() => setSearchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-2xl rounded-2xl overflow-hidden border-[#d4af37]/35 animate-vsr-pop"
          >
              <form
                onSubmit={submitSearch}
                className="flex items-center gap-3 px-4 py-3.5 border-b border-[#d4af37]/20"
              >
                <Search className="h-5 w-5 text-[#d4af37] shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search shirts, jeans, kurtas, hoodies, sizes, fabrics..."
                  className="w-full bg-transparent text-sm sm:text-base text-[#f8f5ee] placeholder:text-[#8f897d] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-[#a5a095] hover:text-[#f8f5ee] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-[#cfc7b6] hover:border-[#d4af37]/50 cursor-pointer"
                >
                  Close
                </button>
              </form>

              <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4">
                {query.trim().length > 0 ? (
                  <div>
                    <p className="mb-2.5 text-[11px] uppercase tracking-[0.2em] text-[#b9ae98]">
                      {loadingSuggestions
                        ? "Searching catalog..."
                        : `Instant Matches (${suggestions.length})`}
                    </p>
                    {loadingSuggestions ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[1, 2, 3, 4].map((n) => (
                          <div key={n} className="h-20 rounded-xl skeleton-gold" />
                        ))}
                      </div>
                    ) : suggestions.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {suggestions.map((p) => (
                          <Link
                            key={p.id}
                            href={`/products/${p.slug}`}
                            onClick={() => {
                              addRecentSearch(query.trim());
                              setSearchOpen(false);
                            }}
                            className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#141418]/80 p-2 hover:border-[#d4af37]/60 transition-colors"
                          >
                            <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg">
                              <Image
                                src={p.images[0] || "/images/mens-shirts.jpg"}
                                alt={p.name}
                                fill
                                sizes="48px"
                                quality={60}
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[#f8f5ee]">
                                {p.name}
                              </p>
                              <p className="text-xs text-[#d4af37] font-semibold mt-0.5">
                                {formatINR(p.price)}
                              </p>
                              <p className="truncate text-[11px] text-[#9b9589]">
                                {p.fabric}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="py-6 text-center text-sm text-[#a5a095]">
                        No matching garments found for &ldquo;{query}&rdquo;.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => submitSearch()}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#f1d78a] hover:bg-[#d4af37]/20 transition-colors cursor-pointer"
                    >
                      View all results for &ldquo;{query.trim()}&rdquo;
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#b9ae98]">
                            <Clock className="h-3.5 w-3.5 text-[#d4af37]" /> Recent Searches
                          </p>
                          <button
                            type="button"
                            onClick={clearRecentSearches}
                            className="text-[11px] text-[#a5a095] hover:text-[#f1d78a] cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {recentSearches.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => submitSearch(undefined, term)}
                              className="rounded-full border border-[#d4af37]/25 bg-[#19191f] px-3 py-1.5 text-xs text-[#e5dcc9] hover:border-[#d4af37] hover:text-[#f1d78a] transition-colors cursor-pointer"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="mb-2.5 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#b9ae98]">
                        <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" /> Popular Searches
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "Satin Shirt",
                          "Tuxedo Blazer",
                          "Kurta",
                          "Selvedge Jeans",
                          "Cargo Pants",
                          "Hoodie",
                          "Kids Nehru",
                          "Silk",
                        ].map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => submitSearch(undefined, tag)}
                            className="rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-1.5 text-xs text-[#d6cebe] hover:border-[#d4af37]/70 hover:bg-[#d4af37]/10 hover:text-[#f1d78a] transition-all cursor-pointer"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm lg:hidden animate-vsr-fade"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="ml-auto flex h-full w-[82vw] max-w-sm flex-col border-l border-[#d4af37]/25 bg-[#0a0a0d] p-5 animate-vsr-drawer"
          >
              <div className="flex items-center justify-between pb-4 border-b border-[#d4af37]/20">
                <BrandLogo idSuffix="mob" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d4af37]/30 text-[#f1d78a] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 flex-1 space-y-1.5 overflow-y-auto">
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium uppercase tracking-[0.14em] text-[#ece4d3] hover:bg-[#d4af37]/10 hover:text-[#f1d78a] transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 text-[#d4af37]/60" />
                  </Link>
                ))}
                <div className="gold-divider my-4" />
                <Link
                  href="/wishlist"
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-[#d6cebe] hover:bg-white/5"
                >
                  <span className="flex items-center gap-2.5">
                    <Heart className="h-4 w-4 text-[#d4af37]" /> Wishlist
                  </span>
                  <span className="text-xs text-[#d4af37]">{wishlist.length}</span>
                </Link>
                <Link
                  href="/enquiry-bag"
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-[#d6cebe] hover:bg-white/5"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 text-[#d4af37]" /> Enquiry Bag
                  </span>
                  <span className="text-xs text-[#d4af37]">{bagCount}</span>
                </Link>
                <Link
                  href="/store"
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-[#d6cebe] hover:bg-white/5"
                >
                  <span className="flex items-center gap-2.5">
                    <Store className="h-4 w-4 text-[#d4af37]" /> Ongole Store Directions
                  </span>
                </Link>
                <Link
                  href="/login"
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-[#e8d39f] hover:bg-[#d4af37]/10"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="h-4 w-4 text-[#d4af37]" /> Sign In / Account
                  </span>
                </Link>
              </div>

              <div className="pt-4 border-t border-white/10 text-center">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#a5a095]">
                  Ongole • Andhra Pradesh
                </p>
                <p className="mt-1 text-xs text-[#d4af37]">
                  In-Store Shopping • WhatsApp Enquiries
                </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
