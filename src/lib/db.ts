/**
 * Live Supabase PostgreSQL repository for Vishnu Sai Readymades.
 * Replaces all local SQLite store/catalogue/analytics/agent data operations
 * with live server-side Supabase REST calls (`cache: "no-store"` so every admin
 * edit appears immediately on the website with zero redeployment).
 */
import { cache } from "react";
import type {
  AdminStats,
  Banner,
  Category,
  EnquiryRecord,
  Offer,
  Product,
  ProductColor,
  StoreSettings,
  Testimonial,
} from "./types";
import { SEED_STORE_SETTINGS } from "./seed-data";
import { supabaseCount, supabaseInsertOne, supabaseRest } from "./supabase-admin";

/**
 * Lightweight TTL + in-flight coalescing cache strictly for PUBLIC, non-personalized
 * catalog/storefront data (never auth, enquiries, admin logs, or user data).
 * Invalidated immediately on every admin mutation via invalidatePublicCatalogCache().
 */
const PUBLIC_CACHE_TTL_MS = 30_000;
type CacheEntry<T> = { value: T; expiresAt: number };
const publicCache = new Map<string, CacheEntry<unknown>>();
const publicInflight = new Map<string, Promise<unknown>>();

export function invalidatePublicCatalogCache(): void {
  publicCache.clear();
}

async function cachedPublicFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = publicCache.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }
  const pending = publicInflight.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const promise = fetcher()
    .then((value) => {
      publicCache.set(key, { value, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
      return value;
    })
    .finally(() => {
      publicInflight.delete(key);
    });
  publicInflight.set(key, promise);
  return promise;
}

const getRawCategories = cache(() =>
  cachedPublicFetch("categories", () =>
    supabaseRest<Array<Record<string, unknown>>>(
      "categories?select=*&order=display_order.asc,id.asc"
    )
  )
);

const getRawProducts = cache(() =>
  cachedPublicFetch("products", () =>
    supabaseRest<Array<Record<string, unknown>>>("products?select=*")
  )
);

function parseJsonArray<T>(val: unknown, fallback: T[]): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function mapProductRow(row: Record<string, unknown>, categoryName?: string): Product {
  const sizes = parseJsonArray<string>(row.sizes, ["M", "L", "XL"]);
  const colors = parseJsonArray<ProductColor>(row.colors, [
    { name: "Obsidian Black", hex: "#111113" },
  ]);
  const images = parseJsonArray<string>(row.images, ["/images/mens-shirts.jpg"]);

  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category_slug: String(row.category_slug),
    category_name:
      categoryName ||
      (row.category_name ? String(row.category_name) : undefined),
    price: Number(row.price),
    original_price:
      row.original_price !== null && row.original_price !== undefined
        ? Number(row.original_price)
        : null,
    description: String(row.description || ""),
    fabric: String(row.fabric || ""),
    fit: String(row.fit || "Tailored Fit"),
    care_info: String(row.care_info || ""),
    sizes,
    colors,
    images,
    stock_status: (row.stock_status as Product["stock_status"]) || "in_stock",
    stock_count: Number(row.stock_count ?? 0),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_trending: Boolean(row.is_trending),
    is_bestseller: Boolean(row.is_bestseller),
    is_featured_offer: Boolean(row.is_featured_offer),
    model_preset: (row.model_preset as Product["model_preset"]) || "shirt",
    inquiry_count: Number(row.inquiry_count || 0),
    wishlist_count: Number(row.wishlist_count || 0),
    views_count: Number(row.views_count || 0),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
  };
}

export async function listCategories(): Promise<Category[]> {
  const [catRows, prodRows] = await Promise.all([
    getRawCategories(),
    getRawProducts(),
  ]);

  return catRows.map((r) => {
    const slug = String(r.slug);
    const product_count = prodRows.filter((p) => {
      if (slug === "new-arrivals") return Boolean(p.is_new_arrival);
      if (slug === "trending-collections") return Boolean(p.is_trending);
      if (slug === "special-offers") {
        return Boolean(p.is_featured_offer) || String(p.category_slug) === "special-offers";
      }
      return String(p.category_slug) === slug;
    }).length;

    return {
      id: Number(r.id),
      slug,
      name: String(r.name),
      description: String(r.description || ""),
      image_url: String(r.image_url || "/images/mens-shirts.jpg"),
      display_order: Number(r.display_order || 0),
      is_featured: Boolean(r.is_featured),
      badge: r.badge ? String(r.badge) : null,
      product_count,
    };
  });
}

export interface ProductQueryFilters {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  fabric?: string;
  stock?: string;
  newArrival?: boolean;
  trending?: boolean;
  bestseller?: boolean;
  discounted?: boolean;
  sort?: string;
  limit?: number;
}

export async function listProducts(filters: ProductQueryFilters = {}): Promise<Product[]> {
  const [prodRows, catRows] = await Promise.all([
    getRawProducts(),
    getRawCategories(),
  ]);

  const catMap = new Map(catRows.map((c) => [String(c.slug), String(c.name)]));
  let items = prodRows.map((r) => mapProductRow(r, catMap.get(String(r.category_slug))));

  if (filters.category && filters.category !== "all") {
    if (filters.category === "new-arrivals") {
      items = items.filter((p) => p.is_new_arrival);
    } else if (filters.category === "trending-collections") {
      items = items.filter((p) => p.is_trending);
    } else if (filters.category === "special-offers") {
      items = items.filter(
        (p) => p.is_featured_offer || p.category_slug === "special-offers"
      );
    } else {
      items = items.filter((p) => p.category_slug === filters.category);
    }
  }

  if (filters.minPrice != null && Number.isFinite(filters.minPrice)) {
    items = items.filter((p) => p.price >= filters.minPrice!);
  }
  if (filters.maxPrice != null && Number.isFinite(filters.maxPrice)) {
    items = items.filter((p) => p.price <= filters.maxPrice!);
  }
  if (filters.stock && filters.stock !== "all") {
    items = items.filter((p) => p.stock_status === filters.stock);
  }
  if (filters.newArrival) items = items.filter((p) => p.is_new_arrival);
  if (filters.trending) items = items.filter((p) => p.is_trending);
  if (filters.bestseller) items = items.filter((p) => p.is_bestseller);
  if (filters.discounted) {
    items = items.filter((p) => p.original_price !== null && p.original_price > p.price);
  }
  if (filters.fabric && filters.fabric !== "all") {
    const f = filters.fabric.toLowerCase();
    items = items.filter((p) => p.fabric.toLowerCase().includes(f));
  }
  if (filters.q && filters.q.trim()) {
    const rawQ = filters.q.trim().toLowerCase();
    const COLOR_SYNONYMS: Record<string, string[]> = {
      black: ["black", "obsidian", "noir", "onyx", "midnight"],
      white: ["white", "ivory", "champagne", "cream"],
      blue: ["blue", "navy", "indigo", "denim"],
      green: ["green", "emerald", "olive"],
      grey: ["grey", "gray", "charcoal", "graphite", "slate"],
      gray: ["gray", "grey", "charcoal", "graphite", "slate"],
      gold: ["gold", "champagne", "bronze", "zari"],
      red: ["red", "maroon", "burgundy", "crimson"],
    };
    const tokens = rawQ
      .split(/\s+/)
      .filter((t) => t.length > 0 && !["in", "for", "with", "and", "the", "a", "an"].includes(t));

    items = items.filter((p) => {
      const haystack = [
        p.name,
        p.description,
        p.fabric,
        p.fit,
        p.category_slug.replace(/-/g, " "),
        p.category_name || "",
        ...p.colors.map((c) => c.name),
      ]
        .join(" ")
        .toLowerCase();

      if (haystack.includes(rawQ)) return true;
      return tokens.every((tok) => {
        const syns = COLOR_SYNONYMS[tok];
        if (syns) return syns.some((s) => haystack.includes(s));
        // Handle simple singular/plural ("shirt" <-> "shirts", "tee" <-> "tees")
        const stem = tok.endsWith("s") && tok.length > 3 ? tok.slice(0, -1) : tok;
        return haystack.includes(tok) || haystack.includes(stem);
      });
    });
  }
  if (filters.size && filters.size !== "all") {
    const target = filters.size.toLowerCase();
    items = items.filter((p) => p.sizes.some((s) => s.toLowerCase() === target));
  }
  if (filters.color && filters.color !== "all") {
    const target = filters.color.toLowerCase();
    items = items.filter((p) =>
      p.colors.some((c) => c.name.toLowerCase().includes(target))
    );
  }

  switch (filters.sort) {
    case "price_asc":
      items.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      items.sort((a, b) => b.price - a.price);
      break;
    case "newest":
      items.sort(
        (a, b) =>
          Number(b.is_new_arrival) - Number(a.is_new_arrival) ||
          b.created_at.localeCompare(a.created_at) ||
          b.id - a.id
      );
      break;
    case "popular":
      items.sort((a, b) => b.inquiry_count - a.inquiry_count || b.views_count - a.views_count);
      break;
    case "discount": {
      const pct = (p: Product) =>
        p.original_price && p.original_price > p.price
          ? (p.original_price - p.price) / p.original_price
          : 0;
      items.sort((a, b) => pct(b) - pct(a));
      break;
    }
    default:
      items.sort(
        (a, b) =>
          Number(b.is_trending) - Number(a.is_trending) ||
          b.inquiry_count - a.inquiry_count ||
          b.id - a.id
      );
  }

  if (filters.limit && filters.limit > 0) {
    items = items.slice(0, filters.limit);
  }
  return items;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const [prodRows, catRows] = await Promise.all([getRawProducts(), getRawCategories()]);
  const row = prodRows.find((r) => String(r.slug) === slug);
  if (!row) return null;
  const cat = catRows.find((c) => String(c.slug) === String(row.category_slug));
  return mapProductRow(row, cat ? String(cat.name) : undefined);
}

export async function getProductById(id: number): Promise<Product | null> {
  const [prodRows, catRows] = await Promise.all([getRawProducts(), getRawCategories()]);
  const row = prodRows.find((r) => Number(r.id) === id);
  if (!row) return null;
  const cat = catRows.find((c) => String(c.slug) === String(row.category_slug));
  return mapProductRow(row, cat ? String(cat.name) : undefined);
}

export async function getFilterFacets(): Promise<{
  sizes: string[];
  colors: string[];
  fabrics: string[];
  minPrice: number;
  maxPrice: number;
}> {
  const all = await listProducts();
  const sizeSet = new Set<string>();
  const colorSet = new Set<string>();
  const fabricSet = new Set<string>();
  let minPrice = Infinity;
  let maxPrice = 0;

  for (const p of all) {
    p.sizes.forEach((s) => sizeSet.add(s));
    p.colors.forEach((c) => colorSet.add(c.name));
    if (p.fabric) fabricSet.add(p.fabric);
    if (p.price < minPrice) minPrice = p.price;
    if (p.price > maxPrice) maxPrice = p.price;
  }

  return {
    sizes: Array.from(sizeSet),
    colors: Array.from(colorSet).sort(),
    fabrics: Array.from(fabricSet).sort(),
    minPrice: Number.isFinite(minPrice) ? minPrice : 0,
    maxPrice: maxPrice || 10000,
  };
}

export const getStoreSettings = cache(async (): Promise<StoreSettings> => {
  try {
    return await cachedPublicFetch("store_settings", async () => {
      const rows = await supabaseRest<Array<Record<string, unknown>>>(
        "store_settings?id=eq.1&select=*&limit=1"
      );
      const row = rows[0];
      if (!row) {
        return { ...SEED_STORE_SETTINGS, updated_at: new Date().toISOString() };
      }
      return {
        store_name: String(row.store_name),
        tagline: String(row.tagline),
        city: String(row.city),
        state: String(row.state),
        country: String(row.country),
        address_line1: String(row.address_line1),
        address_line2: String(row.address_line2),
        landmark: String(row.landmark),
        phone_display: String(row.phone_display),
        phone_raw: String(row.phone_raw),
        whatsapp_raw: String(row.whatsapp_raw),
        email: String(row.email),
        opening_hours: String(row.opening_hours),
        maps_embed_url: String(row.maps_embed_url),
        maps_directions_url: String(row.maps_directions_url),
        instagram_url: String(row.instagram_url),
        hero_heading: String(row.hero_heading),
        hero_tagline: String(row.hero_tagline),
        intro_enabled: Boolean(row.intro_enabled),
        about_story: String(row.about_story),
        updated_at: String(row.updated_at),
      };
    });
  } catch (err) {
    console.error("getStoreSettings Supabase error:", err);
    return { ...SEED_STORE_SETTINGS, updated_at: new Date().toISOString() };
  }
});

export async function listBanners(activeOnly = false): Promise<Banner[]> {
  const rows = await cachedPublicFetch("banners", () =>
    supabaseRest<Array<Record<string, unknown>>>(
      "banners?select=*&order=display_order.asc,id.asc"
    )
  );
  const mapped = rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    subtitle: String(r.subtitle || ""),
    eyebrow: String(r.eyebrow || ""),
    cta_label: String(r.cta_label || "Explore"),
    cta_href: String(r.cta_href || "/collections"),
    image_url: String(r.image_url || "/images/lookbook-banner.jpg"),
    is_active: Boolean(r.is_active),
    display_order: Number(r.display_order || 0),
  }));
  return activeOnly ? mapped.filter((b) => b.is_active) : mapped;
}

export async function listOffers(activeOnly = false): Promise<Offer[]> {
  const rows = await cachedPublicFetch("offers", () =>
    supabaseRest<Array<Record<string, unknown>>>("offers?select=*&order=id.desc")
  );
  const mapped = rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    code: String(r.code || ""),
    description: String(r.description || ""),
    discount_label: String(r.discount_label || ""),
    valid_until: String(r.valid_until || ""),
    is_active: Boolean(r.is_active),
    image_url: String(r.image_url || "/images/special-offers.jpg"),
    category_slug: r.category_slug ? String(r.category_slug) : null,
  }));
  return activeOnly ? mapped.filter((o) => o.is_active) : mapped;
}

export async function listTestimonials(activeOnly = false): Promise<Testimonial[]> {
  const rows = await cachedPublicFetch("testimonials", () =>
    supabaseRest<Array<Record<string, unknown>>>("testimonials?select=*&order=id.desc")
  );
  const mapped = rows.map((r) => ({
    id: Number(r.id),
    author: String(r.author),
    location: String(r.location || "Ongole"),
    rating: Number(r.rating || 5),
    quote: String(r.quote || ""),
    is_active: Boolean(r.is_active),
    created_at: String(r.created_at || ""),
  }));
  return activeOnly ? mapped.filter((t) => t.is_active) : mapped;
}

export async function getAdminStats(): Promise<AdminStats> {
  const [products, categories, offers, enquiries, totalEnqCount, waCount, phoneCount, visitCount] =
    await Promise.all([
      listProducts(),
      listCategories(),
      listOffers(true),
      supabaseRest<Array<Record<string, unknown>>>(
        "enquiries?select=*&order=created_at.desc&limit=30"
      ),
      supabaseCount("enquiries"),
      supabaseCount(
        "enquiries?enquiry_type=in.(whatsapp_product,whatsapp_bag,whatsapp_wishlist)"
      ),
      supabaseCount("enquiries?enquiry_type=eq.phone_call"),
      supabaseCount("enquiries?enquiry_type=eq.store_visit"),
    ]);

  const popularProducts = [...products]
    .sort((a, b) => b.inquiry_count - a.inquiry_count || b.views_count - a.views_count)
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category_slug: p.category_slug,
      image: p.images[0] || "/images/mens-shirts.jpg",
      price: p.price,
      inquiry_count: p.inquiry_count,
      views_count: p.views_count,
      wishlist_count: p.wishlist_count,
      stock_status: p.stock_status,
    }));

  const categoryBreakdown = categories
    .filter((c) => !["new-arrivals", "trending-collections", "special-offers"].includes(c.slug))
    .map((c) => {
      const catProds = products.filter((p) => p.category_slug === c.slug);
      return {
        slug: c.slug,
        name: c.name,
        count: catProds.length,
        enquiries: catProds.reduce((sum, p) => sum + p.inquiry_count, 0),
      };
    });

  return {
    totalProducts: products.length,
    totalCategories: categories.length,
    inStockCount: products.filter((p) => p.stock_status === "in_stock").length,
    lowStockCount: products.filter((p) => p.stock_status === "low_stock").length,
    outOfStockCount: products.filter((p) => p.stock_status === "out_of_stock").length,
    totalEnquiries: totalEnqCount + products.reduce((s, p) => s + p.inquiry_count, 0),
    whatsappEnquiries: waCount,
    phoneClicks: phoneCount,
    visitClicks: visitCount,
    activeOffers: offers.length,
    popularProducts,
    recentEnquiries: enquiries.map((r) => ({
      id: Number(r.id),
      product_id: r.product_id != null ? Number(r.product_id) : null,
      product_name: String(r.product_name),
      enquiry_type: r.enquiry_type as EnquiryRecord["enquiry_type"],
      selected_size: r.selected_size ? String(r.selected_size) : null,
      selected_color: r.selected_color ? String(r.selected_color) : null,
      quantity: Number(r.quantity || 1),
      estimated_total: Number(r.estimated_total || 0),
      items_json:
        typeof r.items_json === "string"
          ? r.items_json
          : r.items_json
          ? JSON.stringify(r.items_json)
          : null,
      customer_note: r.customer_note ? String(r.customer_note) : null,
      created_at: String(r.created_at),
    })),
    categoryBreakdown,
  };
}

export function logAiUsage(
  feature: string,
  provider: string,
  promptPreview: string,
  latencyMs: number
): void {
  supabaseInsertOne("ai_usage_logs", {
    feature,
    provider,
    prompt_preview: promptPreview.slice(0, 140),
    latency_ms: Math.max(0, Math.round(latencyMs)),
  }).catch(() => {});
}

export function logSearchQuery(
  query: string,
  resultsCount: number,
  source: string,
  deviceType: string
): void {
  const clean = query.trim().slice(0, 120);
  if (!clean) return;
  const safeSource = ["search", "smart_search", "vsr_ai_chat"].includes(source)
    ? source
    : "search";
  const safeDevice = ["mobile", "tablet", "desktop"].includes(deviceType)
    ? deviceType
    : "desktop";
  supabaseInsertOne("search_logs", {
    query: clean,
    results_count: Math.max(0, Math.round(resultsCount)),
    source: safeSource,
    device_type: safeDevice,
  }).catch(() => {});
}

export async function logAdminActivity(
  actorName: string,
  action: string,
  details: string
): Promise<void> {
  // Immediately invalidate public catalog cache whenever an admin mutates storefront data
  invalidatePublicCatalogCache();
  try {
    await supabaseInsertOne("admin_activity_logs", {
      actor_name: actorName.slice(0, 100),
      action: action.slice(0, 80),
      details: details.slice(0, 400),
    });
  } catch {
    // Non-fatal audit helper
  }
}

export async function getAiAdminInsights() {
  const [products, stats, searchRows, deviceRows, aiUsageRows, alertsCount] = await Promise.all([
    listProducts(),
    getAdminStats(),
    supabaseRest<Array<{ query: string; results_count: number }>>(
      "search_logs?select=query,results_count&order=id.desc&limit=500"
    ).catch(() => []),
    supabaseRest<Array<{ device_type: string }>>(
      "analytics_events?select=device_type&order=id.desc&limit=1000"
    ).catch(() => []),
    supabaseRest<Array<{ feature: string; provider: string; latency_ms: number }>>(
      "ai_usage_logs?select=feature,provider,latency_ms&order=id.desc&limit=500"
    ).catch(() => []),
    supabaseCount("wishlist_alerts"),
  ]);

  const totalViews = products.reduce((s, p) => s + p.views_count, 0);
  const totalWishlists = products.reduce((s, p) => s + p.wishlist_count, 0);
  const totalInquiries = products.reduce((s, p) => s + p.inquiry_count, 0);

  const searchAgg = new Map<string, { count: number; totalResults: number }>();
  for (const s of searchRows) {
    const term = String(s.query || "").toLowerCase();
    if (!term) continue;
    const prev = searchAgg.get(term) || { count: 0, totalResults: 0 };
    searchAgg.set(term, {
      count: prev.count + 1,
      totalResults: prev.totalResults + Number(s.results_count || 0),
    });
  }
  const popularSearches = Array.from(searchAgg.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 10)
    .map(([term, v]) => ({
      term,
      count: v.count,
      avg_results: Number((v.totalResults / v.count).toFixed(1)),
    }));

  const deviceAgg = new Map<string, number>();
  for (const d of deviceRows) {
    const dt = d.device_type || "desktop";
    deviceAgg.set(dt, (deviceAgg.get(dt) || 0) + 1);
  }
  const deviceBreakdown = Array.from(deviceAgg.entries()).map(([device_type, count]) => ({
    device_type,
    count,
  }));

  const aiAgg = new Map<string, { feature: string; provider: string; calls: number; totalMs: number }>();
  for (const u of aiUsageRows) {
    const key = `${u.feature}::${u.provider}`;
    const prev = aiAgg.get(key) || { feature: u.feature, provider: u.provider, calls: 0, totalMs: 0 };
    aiAgg.set(key, { ...prev, calls: prev.calls + 1, totalMs: prev.totalMs + Number(u.latency_ms || 0) });
  }
  const aiUsage = Array.from(aiAgg.values())
    .sort((a, b) => b.calls - a.calls)
    .map((v) => ({
      feature: v.feature,
      provider: v.provider,
      calls: v.calls,
      avg_ms: Math.round(v.totalMs / v.calls),
    }));

  const colorScores = new Map<string, number>();
  const sizeScores = new Map<string, number>();
  for (const p of products) {
    const w = Math.max(1, p.inquiry_count);
    for (const c of p.colors) colorScores.set(c.name, (colorScores.get(c.name) || 0) + w);
    for (const sz of p.sizes) sizeScores.set(sz, (sizeScores.get(sz) || 0) + w);
  }

  const popularColors = Array.from(colorScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, score]) => ({ name, score }));

  const popularSizes = Array.from(sizeScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([size, score]) => ({ size, score }));

  const conversionRate =
    totalViews > 0 ? Number(((totalInquiries / totalViews) * 100).toFixed(1)) : 0;

  const inventoryInsights = products
    .filter((p) => p.stock_status !== "in_stock" || p.stock_count <= 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      stock_status: p.stock_status,
      stock_count: p.stock_count,
      inquiry_count: p.inquiry_count,
      insight:
        p.stock_status === "out_of_stock"
          ? "Out of stock — customers may switch to alternatives."
          : p.inquiry_count > 10
          ? "High enquiry demand with limited stock — consider restocking."
          : "Low stock level — monitor closely.",
    }));

  const demandForecast = [...products]
    .sort((a, b) => b.inquiry_count * 2 + b.wishlist_count - (a.inquiry_count * 2 + a.wishlist_count))
    .slice(0, 4)
    .map((p) => ({
      product: p.name,
      note:
        p.inquiry_count + p.wishlist_count > 20
          ? "Estimate: Strong continued interest based on current enquiries & wishlist saves."
          : "Estimate: Steady baseline interest based on catalogue activity.",
    }));

  return {
    actual: {
      totalViews,
      totalWishlists,
      totalInquiries,
      conversionRate,
      popularSearches,
      deviceBreakdown,
      popularColors,
      popularSizes,
      aiUsage,
      alertCount: alertsCount,
      categoryBreakdown: stats.categoryBreakdown,
      popularProducts: stats.popularProducts,
    },
    insights: {
      inventoryAlerts: inventoryInsights,
      demandForecast,
      note: "Demand notes are directional estimates derived from actual stored enquiries & wishlist counts.",
    },
  };
}
