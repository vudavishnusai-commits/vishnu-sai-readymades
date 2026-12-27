"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { BagItem, Product, StoreSettings, WishlistItem } from "@/lib/types";
import {
  buildWhatsAppUrl,
  isPlaceholderValue,
} from "@/lib/utils";
import {
  DEFAULT_PERF_PROFILE,
  detectPerfProfile,
  type PerfProfile,
} from "@/lib/perf";

const WISHLIST_KEY = "vsr_wishlist_v1";
const BAG_KEY = "vsr_enquiry_bag_v1";
const SEARCH_KEY = "vsr_recent_searches_v1";
const PREFS_KEY = "vsr_ai_prefs_v1";
const COMPARE_KEY = "vsr_compare_v1";

export interface ToastMessage {
  id: string;
  text: string;
  tone: "gold" | "emerald" | "rose";
}

export interface WhatsAppModalState {
  open: boolean;
  title: string;
  message: string;
  url: string | null;
  hasRealNumber: boolean;
}

interface LogEnquiryPayload {
  product_id?: number | null;
  product_name: string;
  enquiry_type:
    | "whatsapp_product"
    | "whatsapp_bag"
    | "whatsapp_wishlist"
    | "phone_call"
    | "store_visit";
  selected_size?: string | null;
  selected_color?: string | null;
  quantity?: number;
  estimated_total?: number;
  items?: Array<{
    productId: number;
    name: string;
    size?: string;
    color?: string;
    quantity: number;
    price: number;
  }>;
  customer_note?: string | null;
}

interface StoreContextValue {
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  wishlist: WishlistItem[];
  isWishlisted: (productId: number) => boolean;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: number) => void;
  bag: BagItem[];
  bagCount: number;
  bagTotal: number;
  bagDrawerOpen: boolean;
  setBagDrawerOpen: (open: boolean) => void;
  addToBag: (params: {
    product: Product;
    size: string;
    color: string;
    colorHex: string;
    quantity?: number;
    openDrawer?: boolean;
  }) => void;
  updateBagQty: (key: string, quantity: number) => void;
  updateBagVariant: (key: string, size: string, color: string, colorHex: string) => void;
  removeFromBag: (key: string) => void;
  clearBag: () => void;
  recentSearches: string[];
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  deviceTier: "high" | "low";
  perfProfile: PerfProfile;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;
  waModal: WhatsAppModalState;
  closeWaModal: () => void;
  triggerWhatsApp: (params: {
    title: string;
    message: string;
    enquiry?: LogEnquiryPayload;
  }) => void;
  logEnquiry: (payload: LogEnquiryPayload) => void;
  hydrated: boolean;
  personalizationEnabled: boolean;
  setPersonalizationEnabled: (enabled: boolean) => void;
  viewedIds: number[];
  trackProductView: (productId: number, categorySlug?: string) => void;
  clearPersonalizationData: () => void;
  compareList: Product[];
  isCompared: (productId: number) => boolean;
  toggleCompare: (product: Product) => void;
  clearCompare: () => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  initialSettings,
  children,
}: {
  initialSettings: StoreSettings;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [perfProfile, setPerfProfile] = useState<PerfProfile>(DEFAULT_PERF_PROFILE);
  const [deviceTier, setDeviceTier] = useState<"high" | "low">("high");
  const [hydrated, setHydrated] = useState(false);
  const [personalizationEnabled, setPersonalizationEnabledState] = useState(true);
  const [viewedIds, setViewedIds] = useState<number[]>([]);
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [aiOpen, setAiOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [waModal, setWaModal] = useState<WhatsAppModalState>({
    open: false,
    title: "",
    message: "",
    url: null,
    hasRealNumber: false,
  });

  useEffect(() => {
    const profile = detectPerfProfile();
    setPerfProfile(profile);
    setDeviceTier(profile.tier);
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMqChange = () => {
      const next = detectPerfProfile();
      setPerfProfile(next);
      setDeviceTier(next.tier);
    };
    mq?.addEventListener?.("change", onMqChange);
    try {
      const w = localStorage.getItem(WISHLIST_KEY);
      if (w) setWishlist(JSON.parse(w));
      const b = localStorage.getItem(BAG_KEY);
      if (b) setBag(JSON.parse(b));
      const s = localStorage.getItem(SEARCH_KEY);
      if (s) setRecentSearches(JSON.parse(s));
      const p = localStorage.getItem(PREFS_KEY);
      if (p) {
        const parsed = JSON.parse(p);
        if (typeof parsed.enabled === "boolean") setPersonalizationEnabledState(parsed.enabled);
        if (Array.isArray(parsed.viewedIds)) setViewedIds(parsed.viewedIds);
      }
      const c = localStorage.getItem(COMPARE_KEY);
      if (c) setCompareList(JSON.parse(c));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    setHydrated(true);
    return () => mq?.removeEventListener?.("change", onMqChange);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {}
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    } catch {}
  }, [bag, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SEARCH_KEY, JSON.stringify(recentSearches));
    } catch {}
  }, [recentSearches, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ enabled: personalizationEnabled, viewedIds })
      );
    } catch {}
  }, [personalizationEnabled, viewedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareList));
    } catch {}
  }, [compareList, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "gold") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => dismissToast(id), 3200);
    },
    [dismissToast]
  );

  const setPersonalizationEnabled = useCallback(
    (enabled: boolean) => {
      setPersonalizationEnabledState(enabled);
      if (!enabled) {
        setViewedIds([]);
        pushToast("Personalization disabled — browsing history cleared", "gold");
      } else {
        pushToast("Personalized recommendations enabled", "emerald");
      }
    },
    [pushToast]
  );

  const trackProductView = useCallback(
    (productId: number, categorySlug?: string) => {
      if (personalizationEnabled) {
        setViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 16));
      }
      const device =
        typeof window !== "undefined" && window.innerWidth < 768
          ? "mobile"
          : typeof window !== "undefined" && window.innerWidth < 1024
          ? "tablet"
          : "desktop";
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "product_view",
          product_id: productId,
          category_slug: categorySlug || null,
          device_type: device,
        }),
      }).catch(() => {});
    },
    [personalizationEnabled]
  );

  const clearPersonalizationData = useCallback(() => {
    setViewedIds([]);
    setRecentSearches([]);
    try {
      localStorage.removeItem(PREFS_KEY);
      localStorage.removeItem(SEARCH_KEY);
    } catch {}
    pushToast("All local browsing & search history deleted", "gold");
  }, [pushToast]);

  const isCompared = useCallback(
    (productId: number) => compareList.some((p) => p.id === productId),
    [compareList]
  );

  const toggleCompare = useCallback(
    (product: Product) => {
      setCompareList((prev) => {
        if (prev.some((p) => p.id === product.id)) {
          return prev.filter((p) => p.id !== product.id);
        }
        if (prev.length >= 3) {
          pushToast("You can compare up to 3 products at a time", "gold");
          return prev;
        }
        pushToast(`Added "${product.name}" to comparison`, "emerald");
        return [...prev, product];
      });
    },
    [pushToast]
  );

  const clearCompare = useCallback(() => setCompareList([]), []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/store", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // Keep current settings
    }
  }, []);

  const logEnquiry = useCallback((payload: LogEnquiryPayload) => {
    fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }, []);

  const isWishlisted = useCallback(
    (productId: number) => wishlist.some((item) => item.productId === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      setWishlist((prev) => {
        const exists = prev.some((i) => i.productId === product.id);
        fetch("/api/wishlist-track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product_id: product.id, delta: exists ? -1 : 1 }),
        }).catch(() => {});
        if (exists) {
          pushToast(`Removed from wishlist`, "gold");
          return prev.filter((i) => i.productId !== product.id);
        }
        pushToast(`Saved "${product.name}" to wishlist`, "gold");
        return [
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            original_price: product.original_price,
            image: product.images[0] || "/images/mens-shirts.jpg",
            category_slug: product.category_slug,
            sizes: product.sizes,
            colors: product.colors,
            stock_status: product.stock_status,
            addedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [pushToast]
  );

  const removeFromWishlist = useCallback(
    (productId: number) => {
      setWishlist((prev) => prev.filter((i) => i.productId !== productId));
      pushToast("Removed from wishlist", "gold");
    },
    [pushToast]
  );

  const addToBag = useCallback(
    ({
      product,
      size,
      color,
      colorHex,
      quantity = 1,
      openDrawer = false,
    }: {
      product: Product;
      size: string;
      color: string;
      colorHex: string;
      quantity?: number;
      openDrawer?: boolean;
    }) => {
      const key = `${product.id}::${size}::${color}`;
      setBag((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            original_price: product.original_price,
            image: product.images[0] || "/images/mens-shirts.jpg",
            size,
            color,
            colorHex,
            quantity,
            stock_status: product.stock_status,
          },
        ];
      });
      pushToast(`Added "${product.name}" to Enquiry Bag`, "emerald");
      if (openDrawer) setBagDrawerOpen(true);
    },
    [pushToast]
  );

  const updateBagQty = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setBag((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setBag((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(20, quantity) } : i))
    );
  }, []);

  const updateBagVariant = useCallback(
    (key: string, size: string, color: string, colorHex: string) => {
      setBag((prev) => {
        const target = prev.find((i) => i.key === key);
        if (!target) return prev;
        const newKey = `${target.productId}::${size}::${color}`;
        if (newKey === key) return prev;
        const existingNew = prev.find((i) => i.key === newKey);
        if (existingNew) {
          return prev
            .filter((i) => i.key !== key)
            .map((i) =>
              i.key === newKey
                ? { ...i, quantity: Math.min(20, i.quantity + target.quantity) }
                : i
            );
        }
        return prev.map((i) =>
          i.key === key ? { ...i, key: newKey, size, color, colorHex } : i
        );
      });
    },
    []
  );

  const removeFromBag = useCallback(
    (key: string) => {
      setBag((prev) => prev.filter((i) => i.key !== key));
      pushToast("Item removed from Enquiry Bag", "gold");
    },
    [pushToast]
  );

  const clearBag = useCallback(() => setBag([]), []);

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())];
      return next.slice(0, 8);
    });
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const triggerWhatsApp = useCallback(
    ({
      title,
      message,
      enquiry,
    }: {
      title: string;
      message: string;
      enquiry?: LogEnquiryPayload;
    }) => {
      if (enquiry) {
        logEnquiry(enquiry);
      }
      const { url, hasRealNumber } = buildWhatsAppUrl(
        isPlaceholderValue(settings.whatsapp_raw) ? "" : settings.whatsapp_raw,
        message
      );
      setWaModal({
        open: true,
        title,
        message,
        url,
        hasRealNumber,
      });
    },
    [logEnquiry, settings.whatsapp_raw]
  );

  const closeWaModal = useCallback(() => {
    setWaModal((prev) => ({ ...prev, open: false }));
  }, []);

  const bagCount = useMemo(() => bag.reduce((sum, i) => sum + i.quantity, 0), [bag]);
  const bagTotal = useMemo(() => bag.reduce((sum, i) => sum + i.price * i.quantity, 0), [bag]);

  const value = useMemo<StoreContextValue>(
    () => ({
      settings,
      refreshSettings,
      wishlist,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      bag,
      bagCount,
      bagTotal,
      bagDrawerOpen,
      setBagDrawerOpen,
      addToBag,
      updateBagQty,
      updateBagVariant,
      removeFromBag,
      clearBag,
      recentSearches,
      addRecentSearch,
      clearRecentSearches,
      deviceTier,
      perfProfile,
      toasts,
      pushToast,
      dismissToast,
      waModal,
      closeWaModal,
      triggerWhatsApp,
      logEnquiry,
      hydrated,
      personalizationEnabled,
      setPersonalizationEnabled,
      viewedIds,
      trackProductView,
      clearPersonalizationData,
      compareList,
      isCompared,
      toggleCompare,
      clearCompare,
      aiOpen,
      setAiOpen,
    }),
    [
      settings,
      refreshSettings,
      wishlist,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      bag,
      bagCount,
      bagTotal,
      bagDrawerOpen,
      addToBag,
      updateBagQty,
      updateBagVariant,
      removeFromBag,
      clearBag,
      recentSearches,
      addRecentSearch,
      clearRecentSearches,
      deviceTier,
      perfProfile,
      toasts,
      pushToast,
      dismissToast,
      waModal,
      closeWaModal,
      triggerWhatsApp,
      logEnquiry,
      hydrated,
      personalizationEnabled,
      setPersonalizationEnabled,
      viewedIds,
      trackProductView,
      clearPersonalizationData,
      compareList,
      isCompared,
      toggleCompare,
      clearCompare,
      aiOpen,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
