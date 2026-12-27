"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FolderKanban,
  History,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Scale,
  Search,
  Settings,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
  Edit3,
} from "lucide-react";
import type {
  AdminStats,
  AdminUser,
  Banner,
  Category,
  Offer,
  Product,
  ProductColor,
  StockStatus,
  StoreSettings,
  Testimonial,
} from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { compressImageForUpload } from "@/lib/image-compress";
import { useStore } from "./StoreProvider";
import { formatINR, getDiscountPercent, getStockMeta } from "@/lib/utils";
import { ConfirmDialog } from "./admin/ConfirmDialog";
import {
  downloadProductImportTemplate,
  exportProductsToCsv,
  parseCsvText,
} from "./admin/csv";
import type { AdminNotificationItem } from "./admin/NotificationsPanel";

const AnalyticsOverviewTab = dynamic(
  () => import("./admin/AnalyticsOverviewTab").then((m) => m.AnalyticsOverviewTab),
  { ssr: false, loading: () => <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">Loading Analytics...</div> }
);
const EnquiriesTab = dynamic(
  () => import("./admin/EnquiriesTab").then((m) => m.EnquiriesTab),
  { ssr: false, loading: () => <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">Loading Enquiries...</div> }
);
const CustomersTab = dynamic(
  () => import("./admin/CustomersTab").then((m) => m.CustomersTab),
  { ssr: false, loading: () => <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">Loading Customers...</div> }
);
const InventoryTab = dynamic(
  () => import("./admin/InventoryTab").then((m) => m.InventoryTab),
  { ssr: false, loading: () => <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">Loading Inventory...</div> }
);
const ReportsTab = dynamic(
  () => import("./admin/ReportsTab").then((m) => m.ReportsTab),
  { ssr: false, loading: () => <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">Loading Reports...</div> }
);
const NotificationsPanel = dynamic(
  () => import("./admin/NotificationsPanel").then((m) => m.NotificationsPanel),
  { ssr: false }
);

const ProductPreviewModal = dynamic(
  () => import("./admin/ProductPreviewModal").then((m) => m.ProductPreviewModal),
  { ssr: false }
);
const AgentControlCenter = dynamic(
  () => import("./admin/AgentControlCenter").then((m) => m.AgentControlCenter),
  {
    ssr: false,
    loading: () => (
      <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">
        Loading Agent Center...
      </div>
    ),
  }
);
const StoreSettingsTab = dynamic(
  () => import("./admin/StoreSettingsTab").then((m) => m.StoreSettingsTab),
  {
    ssr: false,
    loading: () => (
      <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">
        Loading Store Settings...
      </div>
    ),
  }
);
const PolicyManagementTab = dynamic(
  () => import("./admin/PolicyManagementTab").then((m) => m.PolicyManagementTab),
  {
    ssr: false,
    loading: () => (
      <div className="glass-panel rounded-3xl p-8 text-center text-xs text-[#d4af37]">
        Loading Policy Management...
      </div>
    ),
  }
);

type TabKey =
  | "overview"
  | "analytics"
  | "reports"
  | "ai-insights"
  | "agents"
  | "enquiries"
  | "customers"
  | "inventory"
  | "products"
  | "categories"
  | "banners"
  | "offers"
  | "testimonials"
  | "policies"
  | "settings";

const EMPTY_PRODUCT_FORM = {
  name: "",
  category_slug: "mens-shirts",
  price: 2499,
  original_price: "" as string | number,
  description: "",
  fabric: "Cotton Blend",
  fit: "Tailored Slim Fit",
  care_info: "Gentle cold wash or dry clean.",
  sizesText: "S, M, L, XL, XXL",
  colors: [{ name: "Obsidian Black", hex: "#111113" }] as ProductColor[],
  images: ["/images/mens-shirts.jpg"],
  stock_status: "in_stock" as StockStatus,
  stock_count: 15,
  is_new_arrival: true,
  is_trending: false,
  is_bestseller: false,
  is_featured_offer: false,
  model_preset: "shirt" as Product["model_preset"],
};

export function AdminDashboardClient({
  initialAdmin,
}: {
  initialAdmin: AdminUser | null;
}) {
  const router = useRouter();
  const { pushToast, refreshSettings } = useStore();
  const [admin, setAdmin] = useState<AdminUser | null>(initialAdmin);

  const [tab, setTab] = useState<TabKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [aiInsights, setAiInsights] = useState<{
    actual: {
      totalViews: number;
      totalWishlists: number;
      totalInquiries: number;
      conversionRate: number;
      popularSearches: Array<{ term: string; count: number; avg_results: number }>;
      deviceBreakdown: Array<{ device_type: string; count: number }>;
      popularColors: Array<{ name: string; score: number }>;
      popularSizes: Array<{ size: string; score: number }>;
      lowStockWarnings: Array<{ id: number; name: string; stock_count: number; stock_status: string; inquiry_count: number }>;
      wishlistAlertsOptedIn: number;
      aiUsage: Array<{ feature: string; provider: string; calls: number; avg_ms: number }>;
      externalAiConfigured: boolean;
    };
    forecasts: Array<{ product: string; note: string }>;
  } | null>(null);
  const [draftingAi, setDraftingAi] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  const [prodSearch, setProdSearch] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dragImgIdx, setDragImgIdx] = useState<number | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<StockStatus>("in_stock");
  const [bulkPricePct, setBulkPricePct] = useState<string>("0");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activityLogs, setActivityLogs] = useState<
    Array<{ id: number; actor_name: string; action: string; details: string; created_at: string }>
  >([]);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#d4af37");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
    label: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Category quick form
  const [catForm, setCatForm] = useState({
    id: 0,
    name: "",
    description: "",
    image_url: "/images/mens-shirts.jpg",
    badge: "",
    display_order: 13,
  });

  // Banner quick form
  const [bannerForm, setBannerForm] = useState({
    title: "",
    subtitle: "",
    eyebrow: "FEATURED EDIT",
    cta_label: "Explore Collection",
    cta_href: "/collections",
    image_url: "/images/lookbook-banner.jpg",
  });

  // Offer quick form
  const [offerForm, setOfferForm] = useState({
    title: "",
    code: "",
    description: "",
    discount_label: "UP TO 20% OFF",
    valid_until: "In-Store Limited Edit",
    image_url: "/images/special-offers.jpg",
    category_slug: "special-offers",
  });

  // Testimonial quick form
  const [testForm, setTestForm] = useState({
    author: "",
    location: "Ongole",
    rating: 5,
    quote: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stRes, aiRes, prRes, caRes, baRes, ofRes, teRes, seRes, actRes] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/ai-insights"),
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/banners"),
        fetch("/api/admin/offers"),
        fetch("/api/admin/testimonials"),
        fetch("/api/admin/settings"),
        fetch("/api/admin/activity"),
      ]);

      if (stRes.status === 401) {
        setAdmin(null);
        return;
      }

      if (stRes.ok) setStats((await stRes.json()).stats);
      if (aiRes.ok) setAiInsights(await aiRes.json());
      if (prRes.ok) setProducts((await prRes.json()).products || []);
      if (caRes.ok) setCategories((await caRes.json()).categories || []);
      if (baRes.ok) setBanners((await baRes.json()).banners || []);
      if (ofRes.ok) setOffers((await ofRes.json()).offers || []);
      if (teRes.ok) setTestimonials((await teRes.json()).testimonials || []);
      if (seRes.ok) setSettings((await seRes.json()).settings || null);
      if (actRes.ok) setActivityLogs((await actRes.json()).logs || []);
      const notifRes = await fetch("/api/admin/notifications").catch(() => null);
      if (notifRes && notifRes.ok) {
        const nd = await notifRes.json();
        setNotifications(nd.notifications || []);
        setUnreadCount(Number(nd.unreadCount || 0));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const markNotificationsRead = async (keys: string[]) => {
    setNotifications((prev) =>
      prev.map((n) => (keys.includes(n.key) ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - keys.length));
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys, read: true }),
    }).catch(() => {});
  };

  const handleDuplicateProduct = async (p: Product) => {
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${p.name} (Copy)`,
        category_slug: p.category_slug,
        price: p.price,
        original_price: p.original_price,
        description: p.description,
        fabric: p.fabric,
        fit: p.fit,
        care_info: p.care_info,
        sizes: p.sizes,
        colors: p.colors,
        images: p.images,
        stock_status: p.stock_status,
        stock_count: p.stock_count,
        is_new_arrival: false,
        is_trending: false,
        is_bestseller: false,
        is_featured_offer: false,
        model_preset: p.model_preset,
      }),
    });
    if (res.ok) {
      pushToast(`Duplicated "${p.name}"`, "emerald");
      loadAll();
    } else {
      pushToast("Could not duplicate product", "rose");
    }
  };

  const applyBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Permanently delete ${selectedIds.length} selected product(s)?`)) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", productIds: selectedIds }),
      });
      if (res.ok) {
        const d = await res.json();
        pushToast(`Deleted ${d.deleted} product(s)`, "gold");
        setSelectedIds([]);
        loadAll();
      } else {
        pushToast("Bulk delete failed", "rose");
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleCsvImport = async (file: File | null) => {
    if (!file) return;
    setImportingCsv(true);
    try {
      const text = await file.text();
      const rows = parseCsvText(text);
      if (rows.length === 0) {
        pushToast("No valid rows found in CSV file", "rose");
        return;
      }
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        pushToast(d.error || "CSV import failed", "rose");
        return;
      }
      pushToast(`Imported ${d.created} product(s)${d.errors?.length ? ` (${d.errors.length} skipped)` : ""}`, "emerald");
      loadAll();
    } catch {
      pushToast("Could not read CSV file", "rose");
    } finally {
      setImportingCsv(false);
    }
  };

  useEffect(() => {
    if (admin) {
      loadAll();
    }
  }, [admin, loadAll]);

  const handleLogout = async () => {
    await Promise.allSettled([
      fetch("/api/auth/logout", { method: "POST" }),
      fetch("/api/admin/login", { method: "DELETE" }),
    ]);
    setAdmin(null);
    pushToast("Signed out safely", "gold");
    router.replace("/login?status=signed_out");
    router.refresh();
  };

  const handleUploadImages = async (files: FileList | null): Promise<string[]> => {
    if (!files || files.length === 0) return [];
    const list = Array.from(files);
    if (list.length > 8) {
      const msg = "Please select up to 8 images at a time.";
      setUploadError(msg);
      pushToast(msg, "rose");
      return [];
    }

    setUploading(true);
    setUploadError("");
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < list.length; i++) {
        const rawFile = list[i];
        setUploadProgress({
          done: i,
          total: list.length,
          label: `Optimizing photo ${i + 1} of ${list.length}...`,
        });

        let optimized: File;
        try {
          optimized = await compressImageForUpload(rawFile, {
            maxDimension: 1600,
            quality: 0.85,
            maxBytes: 5 * 1024 * 1024,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : `Could not compress "${rawFile.name}".`;
          setUploadError(msg);
          pushToast(msg, "rose");
          continue;
        }

        setUploadProgress({
          done: i,
          total: list.length,
          label: `Uploading ${i + 1} of ${list.length} (${Math.max(1, Math.round(optimized.size / 1024))} KB)...`,
        });

        const fd = new FormData();
        fd.append("files", optimized);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data.error || `Upload failed for "${rawFile.name}".`;
          setUploadError(msg);
          pushToast(msg, "rose");
          continue;
        }

        const urls: string[] = data.urls || (data.url ? [data.url] : []);
        uploadedUrls.push(...urls);
        setUploadProgress({
          done: i + 1,
          total: list.length,
          label: `Uploaded ${i + 1} of ${list.length}`,
        });
      }

      if (uploadedUrls.length > 0) {
        pushToast(
          uploadedUrls.length === 1
            ? "Photo compressed & uploaded successfully"
            : `${uploadedUrls.length} photos compressed & uploaded successfully`,
          "emerald"
        );
      }
      return uploadedUrls;
    } catch {
      const msg = "Image upload failed due to a network error. Please try again.";
      setUploadError(msg);
      pushToast(msg, "rose");
      return uploadedUrls;
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(null), 1500);
    }
  };

  const openNewProduct = () => {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name,
      category_slug: p.category_slug,
      price: p.price,
      original_price: p.original_price ?? "",
      description: p.description,
      fabric: p.fabric,
      fit: p.fit,
      care_info: p.care_info,
      sizesText: p.sizes.join(", "),
      colors: p.colors.length ? p.colors : [{ name: "Obsidian Black", hex: "#111113" }],
      images: p.images.length ? p.images : ["/images/mens-shirts.jpg"],
      stock_status: p.stock_status,
      stock_count: p.stock_count,
      is_new_arrival: p.is_new_arrival,
      is_trending: p.is_trending,
      is_bestseller: p.is_bestseller,
      is_featured_offer: p.is_featured_offer,
      model_preset: p.model_preset,
    });
    setProductModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const sizes = productForm.sizesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        name: productForm.name.trim(),
        category_slug: productForm.category_slug,
        price: Number(productForm.price),
        original_price:
          productForm.original_price !== "" && Number(productForm.original_price) > 0
            ? Number(productForm.original_price)
            : null,
        description: productForm.description,
        fabric: productForm.fabric,
        fit: productForm.fit,
        care_info: productForm.care_info,
        sizes: sizes.length ? sizes : ["M", "L", "XL"],
        colors: productForm.colors,
        images: productForm.images.filter(Boolean),
        stock_status: productForm.stock_status,
        stock_count: Number(productForm.stock_count) || 0,
        is_new_arrival: productForm.is_new_arrival,
        is_trending: productForm.is_trending,
        is_bestseller: productForm.is_bestseller,
        is_featured_offer: productForm.is_featured_offer,
        model_preset: productForm.model_preset,
      };

      const url = editingProductId
        ? `/api/admin/products/${editingProductId}`
        : "/api/admin/products";
      const res = await fetch(url, {
        method: editingProductId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || "Could not save product", "rose");
        return;
      }
      pushToast(editingProductId ? "Product updated" : "Product added", "emerald");
      setProductModalOpen(false);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id: number, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, { method: "DELETE" });
      if (res.ok) {
        pushToast(`Deleted "${deleteTarget.name}"`, "gold");
        setSelectedIds((prev) => prev.filter((x) => x !== deleteTarget.id));
        setDeleteTarget(null);
        await loadAll();
      } else {
        const d = await res.json().catch(() => ({}));
        pushToast(d.error || "Could not delete product", "rose");
      }
    } finally {
      setDeleting(false);
    }
  };

  const applyBulkStock = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "stock",
          productIds: selectedIds,
          stock_status: bulkStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || "Bulk stock update failed", "rose");
        return;
      }
      pushToast(`Updated stock for ${data.updated} products`, "emerald");
      setSelectedIds([]);
      await loadAll();
    } finally {
      setBulkBusy(false);
    }
  };

  const applyBulkPrice = async () => {
    const pct = Number(bulkPricePct);
    if (selectedIds.length === 0 || Number.isNaN(pct) || pct === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "price_percent",
          productIds: selectedIds,
          percentDelta: pct,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || "Bulk price update failed", "rose");
        return;
      }
      pushToast(`Adjusted prices for ${data.updated} products`, "emerald");
      setSelectedIds([]);
      setBulkPricePct("0");
      await loadAll();
    } finally {
      setBulkBusy(false);
    }
  };

  // Unsaved-changes guard while product editor modal is open
  useEffect(() => {
    if (!productModalOpen) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [productModalOpen]);

  const quickToggleProduct = async (p: Product, patch: Partial<Product>) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      pushToast("Updated product status", "emerald");
      await loadAll();
    }
  };

  const saveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        await refreshSettings();
        pushToast("Store settings saved & live across the site!", "emerald");
      } else {
        pushToast("Failed to save settings", "rose");
      }
    } finally {
      setSaving(false);
    }
  };

  // Unauthenticated visitors are redirected server-side in /admin/page.tsx;
  // this client guard ensures the dashboard stays hidden after logout.
  useEffect(() => {
    if (!admin) {
      router.replace("/login?next=/admin");
    }
  }, [admin, router]);

  if (!admin) {
    return null;
  }

  const filteredProducts = products.filter((p) => {
    const q = prodSearch.toLowerCase();
    const matchesQuery =
      p.name.toLowerCase().includes(q) ||
      p.category_slug.toLowerCase().includes(q) ||
      p.fabric.toLowerCase().includes(q);
    const matchesStock =
      !lowStockOnly || p.stock_status === "low_stock" || p.stock_status === "out_of_stock";
    return matchesQuery && matchesStock;
  });

  const navGroups: Array<{
    heading: string;
    items: Array<{ key: TabKey; label: string; icon: React.ElementType; count?: number }>;
  }> = [
    {
      heading: "Analytics",
      items: [
        { key: "overview", label: "Overview", icon: LayoutDashboard },
        { key: "analytics", label: "Live Analytics", icon: TrendingUp },
        { key: "reports", label: "Reports", icon: FileSpreadsheet },
        { key: "ai-insights", label: "AI Insights", icon: Sparkles },
        { key: "agents", label: "Agent Center", icon: Bot },
      ],
    },
    {
      heading: "Operations",
      items: [
        { key: "enquiries", label: "Enquiries", icon: Inbox },
        { key: "customers", label: "Customers", icon: Users },
        { key: "inventory", label: "Inventory", icon: Boxes },
      ],
    },
    {
      heading: "Catalog",
      items: [
        { key: "products", label: "Products", icon: Package, count: products.length },
        { key: "categories", label: "Categories", icon: FolderKanban, count: categories.length },
        { key: "banners", label: "Banners", icon: ImageIcon, count: banners.length },
        { key: "offers", label: "Offers", icon: Tag, count: offers.length },
      ],
    },
    {
      heading: "Storefront",
      items: [
        { key: "testimonials", label: "Reviews", icon: Star, count: testimonials.length },
        { key: "policies", label: "Policy Management", icon: Scale },
        { key: "settings", label: "Store Settings", icon: Settings },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const currentTabMeta = allNavItems.find((i) => i.key === tab) || allNavItems[0];

  const selectTab = (key: TabKey) => {
    setTab(key);
    setSidebarOpen(false);
  };

  const renderSidebarBody = (mobile = false) => (
    <div className="flex h-full flex-col">
      {/* Sidebar Brand */}
      <div className="flex items-center justify-between gap-2 border-b border-[#d4af37]/18 px-5 py-4">
        <Link href="/" className="min-w-0">
          <BrandLogo idSuffix={mobile ? "adm-mob" : "adm-side"} />
        </Link>
        {mobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-[#c7beab] hover:border-[#d4af37] hover:text-[#f1d78a] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.heading}>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7f8ca3]">
              {group.heading}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectTab(item.key)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-[#13264a] to-[#0f1d38] text-[#f3dc94] border border-[#d4af37]/42 shadow-[0_8px_24px_-12px_rgba(212,175,55,0.5)]"
                        : "border border-transparent text-[#c2c9d6] hover:bg-white/[0.04] hover:text-[#faf7f0]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[#f1d78a]" : "text-[#8e9bb3]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === "number" && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          active
                            ? "bg-[#d4af37]/20 text-[#f3dc94]"
                            : "bg-white/[0.06] text-[#97a3b8]"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Summary + Prominent Logout */}
      <div className="border-t border-[#d4af37]/18 bg-[#060912]/70 p-4 space-y-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d4af37]/45 bg-[#10203d] font-display text-xs font-semibold text-[#f1d78a]">
            {(admin.name || "A").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#f5f7fc]">{admin.name}</p>
            <p className="truncate text-[10px] uppercase tracking-[0.14em] text-[#d4af37]">
              Authorized {admin.role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200 hover:bg-rose-500/20 hover:border-rose-300/60 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#06080f] text-[#f8f5ee] flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-dvh border-r border-[#d4af37]/18 bg-[#080d19] transition-all duration-200 ${
          sidebarCollapsed ? "lg:w-20" : "lg:w-64"
        }`}
      >
        {sidebarCollapsed ? (
          <div className="flex h-full flex-col items-center py-4 gap-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
              className="rounded-xl border border-[#d4af37]/30 p-2 text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <div className="flex-1 overflow-y-auto flex flex-col items-center gap-1.5 w-full px-2">
              {allNavItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={item.label}
                    onClick={() => selectTab(item.key)}
                    className={`rounded-xl p-2.5 cursor-pointer ${
                      active
                        ? "bg-[#13264a] text-[#f1d78a] border border-[#d4af37]/45"
                        : "text-[#9aa8c2] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-xl border border-rose-400/30 p-2 text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          renderSidebarBody(false)
        )}
      </aside>

      {/* Mobile / Tablet Slide-Out Sidebar Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden animate-vsr-fade"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-72 max-w-[84vw] border-r border-[#d4af37]/25 bg-[#080d19] shadow-2xl animate-vsr-rise"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Sticky Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#d4af37]/18 bg-[#080d19]/92 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open dashboard menu"
                className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#0f172a] text-[#f1d78a] cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                aria-label="Toggle sidebar width"
                className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#0f172a] text-[#f1d78a] hover:border-[#d4af37]/55 cursor-pointer"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9aa8c2]">
                  Management Console
                </p>
                <h1 className="truncate font-display text-lg sm:text-xl text-[#faf7f0]">
                  {currentTabMeta.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const term = globalSearch.trim();
                  if (!term) return;
                  setProdSearch(term);
                  setTab("products");
                }}
                className="hidden md:block relative"
              >
                <Search className="h-3.5 w-3.5 text-[#d4af37] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Global product search..."
                  className="w-48 xl:w-60 rounded-full border border-[#d4af37]/25 bg-[#0f172a] py-1.5 pl-9 pr-3 text-xs text-white focus:border-[#f1d78a] focus:outline-none"
                />
              </form>
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Open notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#d4af37]/30 bg-[#0f172a] text-[#f1d78a] hover:bg-[#d4af37]/15 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={openNewProduct}
                className="btn-gold-shimmer hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Product
              </button>
              <Link
                href="/"
                target="_blank"
                className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]"
              >
                <span className="hidden sm:inline">View Site</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="inline-flex lg:hidden items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200 hover:bg-rose-500/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Compact Quick-Jump Tab Pills for Mobile / Tablet */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar border-t border-white/5 px-4 py-2 sm:px-6">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-gold-metallic text-[#09090b] font-semibold"
                      : "border border-white/10 bg-[#0f172a]/75 text-[#c7beab]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {loading && !stats ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 rounded-2xl skeleton-gold" />
            ))}
          </div>
        ) : null}

        {/* --- OVERVIEW TAB --- */}
        {tab === "overview" && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: "Total Products", value: stats.totalProducts, icon: Package, tone: "gold" },
                { label: "Categories", value: stats.totalCategories, icon: FolderKanban, tone: "gold" },
                { label: "Total Enquiries", value: stats.totalEnquiries, icon: MessageCircle, tone: "emerald" },
                { label: "Active Offers", value: stats.activeOffers, icon: Tag, tone: "amber" },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div key={kpi.label} className="glass-panel rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#b4ab98]">
                        {kpi.label}
                      </p>
                      <Icon className="h-4 w-4 text-[#d4af37]" />
                    </div>
                    <p className="mt-3 font-display text-3xl text-gold-gradient">
                      {kpi.value}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Stock summary strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/25 p-4 flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.16em] text-emerald-300">In Stock</span>
                <span className="font-display text-2xl text-emerald-200">{stats.inStockCount}</span>
              </div>
              <div className="rounded-2xl border border-amber-400/25 bg-amber-950/25 p-4 flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.16em] text-amber-300">Low Stock</span>
                <span className="font-display text-2xl text-amber-200">{stats.lowStockCount}</span>
              </div>
              <div className="rounded-2xl border border-rose-400/25 bg-rose-950/25 p-4 flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.16em] text-rose-300">Out of Stock</span>
                <span className="font-display text-2xl text-rose-200">{stats.outOfStockCount}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Popular Products */}
              <div className="lg:col-span-7 glass-panel rounded-2xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-lg text-[#faf7f0]">
                    <BarChart3 className="h-5 w-5 text-[#d4af37]" /> Most Popular Products
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("products")}
                    className="text-xs text-[#f1d78a] hover:underline cursor-pointer"
                  >
                    Manage All
                  </button>
                </div>
                <div className="space-y-3.5">
                  {stats.popularProducts.map((p) => {
                    const maxInq = Math.max(
                      1,
                      ...stats.popularProducts.map((x) => x.inquiry_count)
                    );
                    const pct = Math.max(8, Math.round((p.inquiry_count / maxInq) * 100));
                    return (
                      <div key={p.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="h-10 w-8 rounded object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm text-[#f4ecda]">{p.name}</p>
                              <p className="text-[11px] text-[#9e988c]">
                                {formatINR(p.price)} • {p.views_count} views • {p.wishlist_count} saves
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-[#f1d78a]">
                            {p.inquiry_count} enquiries
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gold-metallic"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Enquiries */}
              <div className="lg:col-span-5 glass-panel rounded-2xl p-5 sm:p-6">
                <h2 className="mb-4 font-display text-lg text-[#faf7f0]">
                  Recent Customer Enquiries
                </h2>
                {stats.recentEnquiries.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#9e988c]">
                    Live WhatsApp, Call, and Store Visit clicks will appear here automatically.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {stats.recentEnquiries.map((eq) => (
                      <div
                        key={eq.id}
                        className="rounded-xl border border-white/10 bg-[#101014] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#f4ecda] truncate">
                            {eq.product_name}
                          </span>
                          <span className="shrink-0 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] text-[#f1d78a]">
                            {eq.enquiry_type.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#9e988c]">
                          {eq.selected_size ? `Size ${eq.selected_size} • ` : ""}
                          {eq.selected_color ? `${eq.selected_color} • ` : ""}
                          Qty {eq.quantity}
                          {eq.estimated_total > 0 ? ` • ${formatINR(eq.estimated_total)}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Admin Activity History */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-display text-lg text-[#faf7f0]">
                <History className="h-5 w-5 text-[#d4af37]" /> Recent Activity History
              </h2>
              {activityLogs.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#9e988c]">
                  Bulk stock/price adjustments and key management actions will be logged here.
                </p>
              ) : (
                <div className="divide-y divide-white/8 max-h-60 overflow-y-auto">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#f1d78a]">{log.actor_name}</span>
                        <span className="mx-1.5 text-[#7f8ca3]">•</span>
                        <span className="text-[#e6e0d2]">{log.details}</span>
                      </div>
                      <span className="shrink-0 text-[10px] text-[#9e988c]">
                        {new Date(log.created_at).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- AGENT CONTROL CENTER TAB (Private Admin Only) --- */}
        {tab === "agents" && (
          <AgentControlCenter pushToast={pushToast} onCatalogChanged={loadAll} />
        )}

        {/* --- AI INSIGHTS TAB --- */}
        {tab === "ai-insights" && aiInsights && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-gold-gradient">
                  AI Business Insights
                </h2>
                <p className="text-xs text-[#a5a095] mt-1">
                  Aggregated strictly from real SQLite store records. Predictions are clearly labelled separately.
                </p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.14em] ${
                  aiInsights.actual.externalAiConfigured
                    ? "border-emerald-400/40 bg-emerald-950/40 text-emerald-300"
                    : "border-[#d4af37]/35 bg-[#d4af37]/10 text-[#f1d78a]"
                }`}
              >
                {aiInsights.actual.externalAiConfigured
                  ? "Gemini API Connected"
                  : "Local Catalogue AI Active (Set GEMINI_API_KEY optionally)"}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#b4ab98]">Enquiry Conversion</p>
                <p className="mt-2 font-display text-3xl text-gold-gradient">
                  {aiInsights.actual.conversionRate}%
                </p>
                <p className="text-[10px] text-[#8f897d] mt-1">Actual enquiries / views</p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#b4ab98]">Total Product Views</p>
                <p className="mt-2 font-display text-3xl text-[#faf7f0]">{aiInsights.actual.totalViews}</p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#b4ab98]">Wishlist Saves</p>
                <p className="mt-2 font-display text-3xl text-[#faf7f0]">{aiInsights.actual.totalWishlists}</p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#b4ab98]">Opted-In Alerts</p>
                <p className="mt-2 font-display text-3xl text-[#faf7f0]">
                  {aiInsights.actual.wishlistAlertsOptedIn}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <p className="font-display text-base text-[#faf7f0]">Popular Colours (Actual)</p>
                {aiInsights.actual.popularColors.map((c) => (
                  <div key={c.name} className="flex justify-between text-xs border-b border-white/8 pb-2">
                    <span className="text-[#d6cebe]">{c.name}</span>
                    <span className="text-[#f1d78a] font-semibold">{c.score} pts</span>
                  </div>
                ))}
              </div>
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <p className="font-display text-base text-[#faf7f0]">Popular Sizes (Actual)</p>
                {aiInsights.actual.popularSizes.map((s) => (
                  <div key={s.size} className="flex justify-between text-xs border-b border-white/8 pb-2">
                    <span className="text-[#d6cebe]">{s.size}</span>
                    <span className="text-[#f1d78a] font-semibold">{s.score} pts</span>
                  </div>
                ))}
              </div>
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <p className="font-display text-base text-[#faf7f0]">Top Search Terms (Actual)</p>
                {aiInsights.actual.popularSearches.length === 0 ? (
                  <p className="text-xs text-[#9e988c]">Live customer &amp; AI chat searches will appear here.</p>
                ) : (
                  aiInsights.actual.popularSearches.map((q) => (
                    <div key={q.term} className="flex justify-between text-xs border-b border-white/8 pb-2">
                      <span className="text-[#d6cebe] truncate pr-2">{q.term}</span>
                      <span className="text-[#f1d78a] shrink-0">{q.count}×</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <p className="font-display text-base text-[#faf7f0]">AI Feature Usage &amp; Latency</p>
                {aiInsights.actual.aiUsage.length === 0 ? (
                  <p className="text-xs text-[#9e988c]">No AI calls recorded yet.</p>
                ) : (
                  aiInsights.actual.aiUsage.map((u) => (
                    <div key={u.feature + u.provider} className="flex justify-between text-xs border-b border-white/8 pb-2">
                      <span className="text-[#d6cebe]">{u.feature} ({u.provider})</span>
                      <span className="text-[#f1d78a]">{u.calls} calls • {u.avg_ms}ms avg</span>
                    </div>
                  ))
                )}
                <div className="pt-2">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#b4ab98] mb-2">
                    Device Traffic Breakdown
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {aiInsights.actual.deviceBreakdown.length === 0 ? (
                      <span className="text-xs text-[#9e988c]">Recording as visitors browse...</span>
                    ) : (
                      aiInsights.actual.deviceBreakdown.map((d) => (
                        <span
                          key={d.device_type}
                          className="rounded-full border border-[#d4af37]/30 px-3 py-1 text-xs capitalize text-[#f1d78a]"
                        >
                          {d.device_type}: {d.count}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5 space-y-3 border-amber-400/25">
                <p className="font-display text-base text-amber-200">
                  Inventory Forecasts (Heuristic Estimate)
                </p>
                {aiInsights.forecasts.length === 0 ? (
                  <p className="text-xs text-[#a5a095]">No urgent restock risks detected right now.</p>
                ) : (
                  aiInsights.forecasts.map((f) => (
                    <div key={f.product} className="rounded-xl border border-amber-400/20 bg-amber-500/8 p-3 text-xs">
                      <p className="font-semibold text-[#faf7f0]">{f.product}</p>
                      <p className="text-amber-200/85 mt-0.5">{f.note}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- PRODUCTS TAB --- */}
        {tab === "products" && (
          <div className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search products by name, category, fabric..."
                    className="w-full rounded-full border border-[#d4af37]/30 bg-[#121216] py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setLowStockOnly((v) => !v)}
                  className={`rounded-full border px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                    lowStockOnly
                      ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                      : "border-white/15 bg-[#121216] text-[#c7beab] hover:border-[#d4af37]/45"
                  }`}
                >
                  {lowStockOnly ? "Showing Low / Out of Stock" : "Filter Low Stock"}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={downloadProductImportTemplate}
                  className="rounded-full border border-white/15 bg-[#121216] px-3.5 py-2.5 text-[11px] font-medium text-[#d6cfc0] hover:border-[#d4af37]/45 cursor-pointer"
                >
                  CSV Template
                </button>
                <label className="btn-outline-gold inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {importingCsv ? "Importing..." : "Import CSV"}
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    disabled={importingCsv}
                    onChange={async (e) => {
                      const inp = e.currentTarget;
                      await handleCsvImport(inp.files?.[0] || null);
                      inp.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => exportProductsToCsv(filteredProducts)}
                  className="btn-outline-gold inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={openNewProduct}
                  className="btn-gold-shimmer inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Add Product
                </button>
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="glass-panel flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border-[#d4af37]/40 p-3.5">
                <span className="text-xs font-semibold text-[#f1d78a]">
                  {selectedIds.length} product{selectedIds.length === 1 ? "" : "s"} selected
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value as StockStatus)}
                    className="rounded-lg border border-[#d4af37]/30 bg-[#0d1424] px-2.5 py-1.5 text-xs text-white"
                    aria-label="Bulk stock status"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={applyBulkStock}
                    className="btn-outline-gold rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase cursor-pointer"
                  >
                    Set Stock
                  </button>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={-50}
                      max={100}
                      step={1}
                      value={bulkPricePct}
                      onChange={(e) => setBulkPricePct(e.target.value)}
                      className="w-16 rounded-lg border border-[#d4af37]/30 bg-[#0d1424] px-2 py-1.5 text-xs text-white"
                      aria-label="Bulk price percent adjustment"
                    />
                    <span className="text-xs text-[#9e988c]">%</span>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={applyBulkPrice}
                      className="btn-gold-shimmer rounded-lg px-3 py-1.5 text-[11px] uppercase cursor-pointer"
                    >
                      Apply Price
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={applyBulkDelete}
                    className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-semibold uppercase text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                  >
                    Bulk Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-xs text-[#a5a095] hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="glass-panel overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#d4af37]/20 bg-[#0d0d11] text-[10px] uppercase tracking-[0.18em] text-[#d4af37]">
                    <tr>
                      <th className="w-10 px-4 py-3.5">
                        <input
                          type="checkbox"
                          aria-label="Select all visible products"
                          checked={
                            filteredProducts.length > 0 &&
                            selectedIds.length === filteredProducts.length
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked ? filteredProducts.map((p) => p.id) : []
                            )
                          }
                          className="h-4 w-4 accent-[#d4af37]"
                        />
                      </th>
                      <th className="px-4 py-3.5">Product</th>
                      <th className="px-4 py-3.5">Price</th>
                      <th className="px-4 py-3.5">Stock</th>
                      <th className="px-4 py-3.5">Badges</th>
                      <th className="px-4 py-3.5">Stats</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {filteredProducts.map((p) => {
                      const disc = getDiscountPercent(p.price, p.original_price);
                      const stock = getStockMeta(p.stock_status);
                      const checked = selectedIds.includes(p.id);
                      return (
                        <tr key={p.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              aria-label={`Select ${p.name}`}
                              onChange={(e) =>
                                setSelectedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, p.id]
                                    : prev.filter((id) => id !== p.id)
                                )
                              }
                              className="h-4 w-4 accent-[#d4af37]"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.images[0] || "/images/mens-shirts.jpg"}
                                alt={p.name}
                                className="h-14 w-11 rounded-lg object-cover border border-white/10 shrink-0"
                              />
                              <div>
                                <p className="font-medium text-[#f4ecda]">{p.name}</p>
                                <p className="text-[11px] text-[#9e988c]">
                                  {p.category_slug} • {p.fabric}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-semibold text-[#f1d78a]">{formatINR(p.price)}</p>
                            {disc > 0 && (
                              <p className="text-[10px] text-emerald-300">
                                MRP {formatINR(p.original_price!)} (-{disc}%)
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <select
                              value={p.stock_status}
                              onChange={(e) =>
                                quickToggleProduct(p, {
                                  stock_status: e.target.value as StockStatus,
                                })
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[11px] bg-[#0e0e12] focus:outline-none ${
                                stock.tone === "emerald"
                                  ? "border-emerald-400/35 text-emerald-300"
                                  : stock.tone === "amber"
                                  ? "border-amber-400/35 text-amber-300"
                                  : "border-rose-400/35 text-rose-300"
                              }`}
                            >
                              <option value="in_stock">In Stock ({p.stock_count})</option>
                              <option value="low_stock">Low Stock ({p.stock_count})</option>
                              <option value="out_of_stock">Out of Stock</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  quickToggleProduct(p, { is_new_arrival: !p.is_new_arrival })
                                }
                                className={`rounded-full px-2 py-0.5 text-[10px] border cursor-pointer ${
                                  p.is_new_arrival
                                    ? "border-[#d4af37] bg-[#d4af37]/20 text-[#f1d78a]"
                                    : "border-white/15 text-[#8f897d]"
                                }`}
                              >
                                New
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  quickToggleProduct(p, { is_trending: !p.is_trending })
                                }
                                className={`rounded-full px-2 py-0.5 text-[10px] border cursor-pointer ${
                                  p.is_trending
                                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                                    : "border-white/15 text-[#8f897d]"
                                }`}
                              >
                                Trending
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[11px] text-[#aca495] whitespace-nowrap">
                            {p.inquiry_count} enq • {p.views_count} views
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                className="rounded-lg border border-[#d4af37]/30 p-2 text-[#f1d78a] hover:bg-[#d4af37]/15 cursor-pointer"
                                aria-label="Edit product"
                                title="Edit"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateProduct(p)}
                                className="rounded-lg border border-sky-400/30 p-2 text-sky-200 hover:bg-sky-500/15 cursor-pointer"
                                aria-label="Duplicate product"
                                title="Duplicate"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteProduct(p.id, p.name)}
                                className="rounded-lg border border-rose-400/25 p-2 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                                aria-label="Delete product"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- CATEGORIES TAB --- */}
        {tab === "categories" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 glass-panel rounded-2xl p-5 h-fit">
              <h2 className="font-display text-lg text-[#faf7f0] mb-4">
                Add New Category
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/categories", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      name: catForm.name,
                      description: catForm.description,
                      image_url: catForm.image_url,
                      badge: catForm.badge || null,
                      display_order: Number(catForm.display_order) || 13,
                    }),
                  });
                  if (res.ok) {
                    setCatForm({
                      id: 0,
                      name: "",
                      description: "",
                      image_url: "/images/mens-shirts.jpg",
                      badge: "",
                      display_order: 13,
                    });
                    pushToast("Category created", "emerald");
                    loadAll();
                  }
                }}
                className="space-y-3"
              >
                <input
                  required
                  placeholder="Category Name"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
                <input
                  placeholder="Badge (optional, e.g. Festive)"
                  value={catForm.badge}
                  onChange={(e) => setCatForm({ ...catForm, badge: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Short description"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
                <input
                  placeholder="Image URL"
                  value={catForm.image_url}
                  onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                />
                <label className="btn-outline-gold flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Upload Cover Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const urls = await handleUploadImages(e.target.files);
                      if (urls[0]) setCatForm((f) => ({ ...f, image_url: urls[0] }));
                    }}
                  />
                </label>
                <button
                  type="submit"
                  className="btn-gold-shimmer w-full rounded-xl py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Save Category
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="glass-panel flex items-center gap-3.5 rounded-2xl p-3.5"
                >
                  <img
                    src={c.image_url}
                    alt={c.name}
                    className="h-20 w-16 rounded-xl object-cover shrink-0 border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm text-[#faf7f0] truncate">{c.name}</p>
                    <p className="text-[11px] text-[#9e988c] truncate">
                      {c.product_count ?? 0} styles • /{c.slug}
                    </p>
                    {c.badge && (
                      <span className="mt-1 inline-block rounded-full border border-[#d4af37]/40 px-2 py-0.5 text-[9px] uppercase text-[#f1d78a]">
                        {c.badge}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete category "${c.name}"?`)) return;
                      await fetch(`/api/admin/categories?id=${c.id}`, { method: "DELETE" });
                      pushToast("Category removed", "gold");
                      loadAll();
                    }}
                    className="rounded-lg border border-rose-400/20 p-2 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                    aria-label="Delete category"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- BANNERS TAB --- */}
        {tab === "banners" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 glass-panel rounded-2xl p-5 h-fit">
              <h2 className="font-display text-lg text-[#faf7f0] mb-4">Add Homepage Banner</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/banners", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(bannerForm),
                  });
                  if (res.ok) {
                    setBannerForm({
                      title: "",
                      subtitle: "",
                      eyebrow: "FEATURED EDIT",
                      cta_label: "Explore Collection",
                      cta_href: "/collections",
                      image_url: "/images/lookbook-banner.jpg",
                    });
                    pushToast("Banner created", "emerald");
                    loadAll();
                  }
                }}
                className="space-y-3"
              >
                <input
                  required
                  placeholder="Banner Title"
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Eyebrow Label"
                  value={bannerForm.eyebrow}
                  onChange={(e) => setBannerForm({ ...bannerForm, eyebrow: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <textarea
                  rows={2}
                  placeholder="Subtitle"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="CTA Label"
                  value={bannerForm.cta_label}
                  onChange={(e) => setBannerForm({ ...bannerForm, cta_label: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Target Link (e.g., /collections)"
                  value={bannerForm.cta_href}
                  onChange={(e) => setBannerForm({ ...bannerForm, cta_href: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Image URL"
                  value={bannerForm.image_url}
                  onChange={(e) => setBannerForm({ ...bannerForm, image_url: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <label className="btn-outline-gold flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Upload Banner
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const urls = await handleUploadImages(e.target.files);
                      if (urls[0]) setBannerForm((b) => ({ ...b, image_url: urls[0] }));
                    }}
                  />
                </label>
                <button
                  type="submit"
                  className="btn-gold-shimmer w-full rounded-xl py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Publish Banner
                </button>
              </form>
            </div>
            <div className="lg:col-span-8 space-y-4">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="glass-panel flex flex-col sm:flex-row gap-4 rounded-2xl p-4 items-start sm:items-center"
                >
                  <img
                    src={b.image_url}
                    alt={b.title}
                    className="h-28 w-full sm:w-44 rounded-xl object-cover border border-white/10"
                  />
                  <div className="flex-1">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">
                      {b.eyebrow}
                    </p>
                    <p className="font-display text-lg text-[#faf7f0]">{b.title}</p>
                    <p className="text-xs text-[#a8a194] mt-1">{b.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/banners", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: b.id, is_active: !b.is_active }),
                        });
                        loadAll();
                      }}
                      className={`rounded-full px-3 py-1 text-[10px] uppercase border cursor-pointer ${
                        b.is_active
                          ? "border-emerald-400/40 bg-emerald-950/50 text-emerald-300"
                          : "border-white/20 text-[#9e988c]"
                      }`}
                    >
                      {b.is_active ? "Active" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/banners?id=${b.id}`, { method: "DELETE" });
                        loadAll();
                      }}
                      className="rounded-lg border border-rose-400/25 p-2 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- OFFERS TAB --- */}
        {tab === "offers" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 glass-panel rounded-2xl p-5 h-fit">
              <h2 className="font-display text-lg text-[#faf7f0] mb-4">Add Promotional Offer</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/offers", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(offerForm),
                  });
                  if (res.ok) {
                    setOfferForm({
                      title: "",
                      code: "",
                      description: "",
                      discount_label: "UP TO 20% OFF",
                      valid_until: "In-Store Limited Edit",
                      image_url: "/images/special-offers.jpg",
                      category_slug: "special-offers",
                    });
                    pushToast("Offer published", "emerald");
                    loadAll();
                  }
                }}
                className="space-y-3"
              >
                <input
                  required
                  placeholder="Offer Title"
                  value={offerForm.title}
                  onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Discount Label (e.g., UP TO 25% OFF)"
                  value={offerForm.discount_label}
                  onChange={(e) => setOfferForm({ ...offerForm, discount_label: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Promo Reference Code"
                  value={offerForm.code}
                  onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <textarea
                  rows={2}
                  placeholder="Offer description"
                  value={offerForm.description}
                  onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Validity note"
                  value={offerForm.valid_until}
                  onChange={(e) => setOfferForm({ ...offerForm, valid_until: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                />
                <button
                  type="submit"
                  className="btn-gold-shimmer w-full rounded-xl py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Save Offer
                </button>
              </form>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {offers.map((o) => (
                <div key={o.id} className="glass-panel rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="rounded-full bg-gold-metallic px-2.5 py-0.5 text-[10px] font-bold text-[#09090b] truncate">
                        {o.discount_label}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                          o.is_active
                            ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                            : "border border-white/15 bg-white/5 text-[#a8a194]"
                        }`}
                      >
                        {o.is_active ? "Live" : "Hidden"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/admin/offers", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: o.id, is_active: !o.is_active }),
                          });
                          if (res.ok) {
                            pushToast(o.is_active ? "Offer hidden from storefront" : "Offer published live", "gold");
                            loadAll();
                          } else {
                            pushToast("Failed to update offer status", "rose");
                          }
                        }}
                        className="rounded-full border border-[#d4af37]/30 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
                      >
                        {o.is_active ? "Hide" : "Publish"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${o.title}`}
                        onClick={async () => {
                          const res = await fetch(`/api/admin/offers?id=${o.id}`, { method: "DELETE" });
                          if (res.ok) {
                            pushToast("Offer deleted", "gold");
                            loadAll();
                          } else {
                            pushToast("Failed to delete offer", "rose");
                          }
                        }}
                        className="text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-display text-base text-[#faf7f0]">{o.title}</h3>
                  <p className="text-xs text-[#a8a194]">{o.description}</p>
                  <p className="text-[11px] text-[#d4af37]">{o.valid_until}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- TESTIMONIALS TAB --- */}
        {tab === "testimonials" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 glass-panel rounded-2xl p-5 h-fit">
              <h2 className="font-display text-lg text-[#faf7f0] mb-4">Add Customer Review</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/testimonials", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(testForm),
                  });
                  if (res.ok) {
                    setTestForm({ author: "", location: "Ongole", rating: 5, quote: "" });
                    pushToast("Review added", "emerald");
                    loadAll();
                  }
                }}
                className="space-y-3"
              >
                <input
                  required
                  placeholder="Customer Name"
                  value={testForm.author}
                  onChange={(e) => setTestForm({ ...testForm, author: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <input
                  placeholder="Location"
                  value={testForm.location}
                  onChange={(e) => setTestForm({ ...testForm, location: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Customer review quote..."
                  value={testForm.quote}
                  onChange={(e) => setTestForm({ ...testForm, quote: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                />
                <button
                  type="submit"
                  className="btn-gold-shimmer w-full rounded-xl py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Publish Review
                </button>
              </form>
            </div>
            <div className="lg:col-span-8 space-y-3">
              {testimonials.map((t) => (
                <div key={t.id} className="glass-panel rounded-2xl p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                          t.is_active
                            ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                            : "border border-white/15 bg-white/5 text-[#a8a194]"
                        }`}
                      >
                        {t.is_active ? "Published" : "Hidden"}
                      </span>
                    </div>
                    <p className="font-editorial text-lg italic text-[#f1e9d8]">&ldquo;{t.quote}&rdquo;</p>
                    <p className="mt-2 text-xs text-[#d4af37]">
                      {t.author} • {t.location}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/admin/testimonials", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: t.id, is_active: !t.is_active }),
                        });
                        if (res.ok) {
                          pushToast(t.is_active ? "Review hidden from storefront" : "Review published live", "gold");
                          loadAll();
                        } else {
                          pushToast("Failed to update review status", "rose");
                        }
                      }}
                      className="rounded-full border border-[#d4af37]/30 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
                    >
                      {t.is_active ? "Hide" : "Publish"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete review by ${t.author}`}
                      onClick={async () => {
                        const res = await fetch(`/api/admin/testimonials?id=${t.id}`, { method: "DELETE" });
                        if (res.ok) {
                          pushToast("Review deleted", "gold");
                          loadAll();
                        } else {
                          pushToast("Failed to delete review", "rose");
                        }
                      }}
                      className="text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- ADVANCED ANALYTICS TAB --- */}
        {tab === "analytics" && <AnalyticsOverviewTab />}

        {/* --- REPORTS TAB --- */}
        {tab === "reports" && <ReportsTab onToast={pushToast} />}

        {/* --- ENQUIRIES TAB --- */}
        {tab === "enquiries" && <EnquiriesTab onToast={pushToast} />}

        {/* --- CUSTOMERS TAB --- */}
        {tab === "customers" && <CustomersTab onToast={pushToast} />}

        {/* --- INVENTORY TAB --- */}
        {tab === "inventory" && (
          <InventoryTab onToast={pushToast} onInventoryChanged={loadAll} />
        )}

        {/* --- POLICY MANAGEMENT TAB --- */}
        {tab === "policies" && (
          <PolicyManagementTab
            onToast={pushToast}
            fallbackStoreSettings={settings}
          />
        )}

        {/* --- STORE SETTINGS TAB --- */}
        {tab === "settings" && settings && (
          <StoreSettingsTab
            settings={settings}
            saving={saving}
            onChange={setSettings}
            onSubmit={saveStoreSettings}
          />
        )}
      </main>

      {/* --- PRODUCT ADD / EDIT MODAL --- */}
      {productModalOpen && (
        <div
          onClick={() => setProductModalOpen(false)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
        >
          <form
            onSubmit={saveProduct}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel my-auto w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-[#d4af37]/40 p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3.5">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl text-gold-gradient">
                  {editingProductId ? "Edit Product" : "Add New Product"}
                </h2>
                <button
                  type="button"
                  disabled={draftingAi}
                  onClick={async () => {
                    setDraftingAi(true);
                    try {
                      const res = await fetch("/api/ai/admin-suggest", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          hintName: productForm.name,
                          categorySlug: productForm.category_slug,
                          colorName: productForm.colors[0]?.name || "Obsidian Black",
                          imageFilename: productForm.images[0]?.split("/").pop() || "",
                        }),
                      });
                      if (res.ok) {
                        const { suggestion } = await res.json();
                        setProductForm((f) => ({
                          ...f,
                          name: f.name || suggestion.name,
                          description: f.description || suggestion.description,
                        }));
                        pushToast("AI draft applied — verify fabric, price & stock before saving!", "gold");
                      }
                    } finally {
                      setDraftingAi(false);
                    }
                  }}
                  className="btn-outline-gold inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  {draftingAi ? "Drafting..." : "AI Draft Assist"}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Product Name
                </label>
                <input
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Category
                </label>
                <select
                  value={productForm.category_slug}
                  onChange={(e) =>
                    setProductForm({ ...productForm, category_slug: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                >
                  {categories
                    .filter(
                      (c) => !["new-arrivals", "trending-collections"].includes(c.slug)
                    )
                    .map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  3D Showcase Silhouette
                </label>
                <select
                  value={productForm.model_preset}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      model_preset: e.target.value as Product["model_preset"],
                    })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                >
                  <option value="shirt">Shirt / Tee</option>
                  <option value="blazer">Blazer / Jacket</option>
                  <option value="kurta">Kurta / Traditional</option>
                  <option value="hoodie">Hoodie</option>
                  <option value="denim">Jeans / Denim</option>
                  <option value="trousers">Trousers / Cargo</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Selling Price (INR)
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  value={productForm.price}
                  onChange={(e) =>
                    setProductForm({ ...productForm, price: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Original / MRP Price (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={productForm.original_price}
                  onChange={(e) =>
                    setProductForm({ ...productForm, original_price: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Fabric
                </label>
                <input
                  value={productForm.fabric}
                  onChange={(e) => setProductForm({ ...productForm, fabric: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Fit Profile
                </label>
                <input
                  value={productForm.fit}
                  onChange={(e) => setProductForm({ ...productForm, fit: e.target.value })}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Stock Status
                </label>
                <select
                  value={productForm.stock_status}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      stock_status: e.target.value as StockStatus,
                    })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Limited Pieces</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  min={0}
                  value={productForm.stock_count}
                  onChange={(e) =>
                    setProductForm({ ...productForm, stock_count: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Sizes (comma separated)
                </label>
                <input
                  value={productForm.sizesText}
                  onChange={(e) =>
                    setProductForm({ ...productForm, sizesText: e.target.value })
                  }
                  placeholder="S, M, L, XL, XXL"
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1.5">
                  Colours
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {productForm.colors.map((c, idx) => (
                    <span
                      key={c.name + idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#121216] px-2.5 py-1 text-xs"
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            colors: productForm.colors.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-[#9e988c] hover:text-rose-400 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Colour name"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    className="flex-1 rounded-xl border border-white/15 bg-[#0f0f13] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    className="h-9 w-12 rounded-lg bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newColorName.trim()) return;
                      setProductForm({
                        ...productForm,
                        colors: [
                          ...productForm.colors,
                          { name: newColorName.trim(), hex: newColorHex },
                        ],
                      });
                      setNewColorName("");
                    }}
                    className="btn-outline-gold rounded-xl px-3 text-xs cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1.5">
                  Product Images (Drag to reorder • First image is Cover)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {productForm.images.map((src, idx) => (
                    <div
                      key={src + idx}
                      draggable
                      onDragStart={() => setDragImgIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragImgIdx === null || dragImgIdx === idx) return;
                        const next = [...productForm.images];
                        const [moved] = next.splice(dragImgIdx, 1);
                        next.splice(idx, 0, moved);
                        setProductForm({ ...productForm, images: next });
                        setDragImgIdx(null);
                      }}
                      onDragEnd={() => setDragImgIdx(null)}
                      title="Drag to reorder image"
                      className={`relative h-20 w-16 overflow-hidden rounded-lg border cursor-move transition-opacity ${
                        idx === 0 ? "border-[#d4af37]" : "border-white/15"
                      } ${dragImgIdx === idx ? "opacity-50" : "opacity-100"}`}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute left-0.5 bottom-0.5 rounded bg-[#d4af37] px-1 py-0.2 text-[8px] font-bold uppercase text-[#09090b]">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            images: productForm.images.filter((_, i) => i !== idx),
                          })
                        }
                        className="absolute right-0.5 top-0.5 rounded-full bg-black/80 p-0.5 text-rose-300 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                  <label className="btn-gold inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs cursor-pointer shrink-0">
                    <Camera className="h-3.5 w-3.5" />
                    {uploading ? "Uploading..." : "Take Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      disabled={uploading}
                      onChange={async (e) => {
                        const input = e.currentTarget;
                        const urls = await handleUploadImages(input.files);
                        input.value = "";
                        if (urls.length > 0) {
                          setProductForm((f) => ({
                            ...f,
                            images: [...f.images, ...urls],
                          }));
                        }
                      }}
                    />
                  </label>
                  <label className="btn-outline-gold inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs cursor-pointer shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Uploading..." : "Gallery / Files"}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      disabled={uploading}
                      onChange={async (e) => {
                        const input = e.currentTarget;
                        const urls = await handleUploadImages(input.files);
                        input.value = "";
                        if (urls.length > 0) {
                          setProductForm((f) => ({
                            ...f,
                            images: [...f.images, ...urls],
                          }));
                        }
                      }}
                    />
                  </label>
                  <div className="flex flex-1 gap-2">
                    <input
                      placeholder="/images/custom.jpg or https://..."
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="flex-1 rounded-xl border border-white/15 bg-[#0f0f13] px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newImageUrl.trim()) return;
                        setProductForm({
                          ...productForm,
                          images: [...productForm.images, newImageUrl.trim()],
                        });
                        setNewImageUrl("");
                      }}
                      className="btn-outline-gold rounded-xl px-3 text-xs cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
                {(uploadProgress || uploadError) && (
                  <div className="mt-2 space-y-1.5">
                    {uploadProgress && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#d4af37]">
                          <span>{uploadProgress.label}</span>
                          <span>
                            {Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full bg-gold-metallic transition-all duration-300"
                            style={{
                              width: `${Math.round(
                                (uploadProgress.done / Math.max(1, uploadProgress.total)) * 100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {uploadError && (
                      <p className="text-[11px] text-rose-300" role="alert">
                        {uploadError}
                      </p>
                    )}
                  </div>
                )}
                <p className="mt-1.5 text-[10px] text-[#8f897d]">
                  Auto-resized to max 1600px (WebP/JPEG 85%, under 5 MB) for fast mobile uploads.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                {[
                  { key: "is_new_arrival", label: "New Arrival" },
                  { key: "is_trending", label: "Trending" },
                  { key: "is_bestseller", label: "Best Seller" },
                  { key: "is_featured_offer", label: "Special Offer" },
                ].map((b) => (
                  <label key={b.key} className="inline-flex items-center gap-2 text-xs text-[#e6d6aa] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm[b.key as keyof typeof productForm])}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          [b.key]: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#d4af37]"
                    />
                    {b.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="btn-outline-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs uppercase cursor-pointer"
              >
                <Eye className="h-4 w-4" /> Preview
              </button>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="btn-outline-gold rounded-xl px-5 py-2.5 text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-gold-shimmer inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? "Saving..." : editingProductId ? "Save Updates" : "Create Product"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <ProductPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        data={productForm}
      />

      <NotificationsPanel
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={markNotificationsRead}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to permanently remove "${deleteTarget?.name || ""}" from the catalogue?`}
        confirmLabel="Delete Product"
        busy={deleting}
        onConfirm={confirmDeleteProduct}
        onCancel={() => setDeleteTarget(null)}
      />
      </div>
    </div>
  );
}
