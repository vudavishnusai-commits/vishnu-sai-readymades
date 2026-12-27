import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authorization";
import { listCategories, listOffers, listProducts } from "@/lib/db";
import { supabaseRest } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

function resolveDateWindow(range: string, fromParam: string | null, toParam: string | null) {
  const now = new Date();
  const end = toParam ? new Date(`${toParam}T23:59:59.999Z`) : now;
  if (range === "all") return { start: null as Date | null, end, granularity: "month" as const };
  if (range === "custom" && fromParam) {
    const start = new Date(`${fromParam}T00:00:00.000Z`);
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000));
    return {
      start: Number.isNaN(start.getTime()) ? null : start,
      end,
      granularity: days <= 35 ? ("day" as const) : days <= 180 ? ("week" as const) : ("month" as const),
    };
  }
  const days = range === "7d" ? 7 : range === "90d" ? 90 : range === "365d" ? 365 : 30;
  const start = new Date(end.getTime() - days * 86_400_000);
  return {
    start,
    end,
    granularity: days <= 31 ? ("day" as const) : days <= 120 ? ("week" as const) : ("month" as const),
  };
}

function bucketKey(iso: string, granularity: "day" | "week" | "month"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "unknown";
  if (granularity === "day") return d.toISOString().slice(0, 10);
  if (granularity === "month") return d.toISOString().slice(0, 7);
  // ISO week start (Monday)
  const day = (d.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return monday.toISOString().slice(0, 10);
}

async function countRegisteredCustomers(): Promise<number> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return 0;
  try {
    const r = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=1000`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!r.ok) return 0;
    const data = (await r.json()) as { users?: Array<unknown>; total?: number };
    return typeof data.total === "number" ? data.total : data.users?.length || 0;
  } catch {
    return 0;
  }
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const sp = req.nextUrl.searchParams;
    const range = sp.get("range") || "30d";
    const { start, end, granularity } = resolveDateWindow(range, sp.get("from"), sp.get("to"));

    const [products, categories, offers, totalCustomers, events, enquiries] = await Promise.all([
      listProducts(),
      listCategories(),
      listOffers(false),
      countRegisteredCustomers(),
      supabaseRest<
        Array<{ id: number; event_type: string; device_type: string; created_at: string }>
      >("analytics_events?select=id,event_type,device_type,created_at&order=created_at.desc&limit=2000").catch(
        () => []
      ),
      supabaseRest<
        Array<{ id: number; enquiry_type: string; quantity: number; created_at: string }>
      >("enquiries?select=id,enquiry_type,quantity,created_at&order=created_at.desc&limit=2000").catch(
        () => []
      ),
    ]);

    const inWindow = (iso: string) => {
      const t = new Date(iso).getTime();
      if (Number.isNaN(t)) return false;
      if (start && t < start.getTime()) return false;
      return t <= end.getTime();
    };

    const filteredEvents = events.filter((e) => inWindow(e.created_at));
    const filteredEnquiries = enquiries.filter((e) => inWindow(e.created_at));

    const totalWishlists = products.reduce((sum, p) => sum + (p.wishlist_count || 0), 0);
    const totalViews = products.reduce((sum, p) => sum + (p.views_count || 0), 0);
    const totalBagEnquiries = enquiries.filter((e) => e.enquiry_type === "whatsapp_bag").length;

    const bucketMap = new Map<string, { label: string; visits: number; enquiries: number }>();
    for (const e of filteredEvents) {
      const k = bucketKey(e.created_at, granularity);
      const curr = bucketMap.get(k) || { label: k, visits: 0, enquiries: 0 };
      curr.visits += 1;
      bucketMap.set(k, curr);
    }
    for (const enq of filteredEnquiries) {
      const k = bucketKey(enq.created_at, granularity);
      const curr = bucketMap.get(k) || { label: k, visits: 0, enquiries: 0 };
      curr.enquiries += 1;
      bucketMap.set(k, curr);
    }

    const timeline = Array.from(bucketMap.values()).sort((a, b) => a.label.localeCompare(b.label));

    const deviceCounts = new Map<string, number>();
    for (const e of filteredEvents) {
      const d = e.device_type || "desktop";
      deviceCounts.set(d, (deviceCounts.get(d) || 0) + 1);
    }

    const topViewed = [...products]
      .sort((a, b) => b.views_count - a.views_count)
      .slice(0, 6)
      .map((p) => ({ id: p.id, name: p.name, category: p.category_slug, value: p.views_count }));

    const topWishlisted = [...products]
      .sort((a, b) => b.wishlist_count - a.wishlist_count)
      .slice(0, 6)
      .map((p) => ({ id: p.id, name: p.name, category: p.category_slug, value: p.wishlist_count }));

    const topEnquired = [...products]
      .sort((a, b) => b.inquiry_count - a.inquiry_count)
      .slice(0, 6)
      .map((p) => ({ id: p.id, name: p.name, category: p.category_slug, value: p.inquiry_count }));

    const categoryBreakdown = categories
      .filter((c) => !["new-arrivals", "trending-collections", "special-offers"].includes(c.slug))
      .map((c) => {
        const list = products.filter((p) => p.category_slug === c.slug);
        return {
          name: c.name,
          slug: c.slug,
          products: list.length,
          enquiries: list.reduce((s, p) => s + p.inquiry_count, 0),
          views: list.reduce((s, p) => s + p.views_count, 0),
          stock: list.reduce((s, p) => s + p.stock_count, 0),
        };
      })
      .sort((a, b) => b.enquiries - a.enquiries || b.products - a.products);

    return NextResponse.json({
      range,
      granularity,
      kpis: {
        totalProducts: products.length,
        totalCollections: categories.length,
        totalCustomers,
        totalEnquiries: enquiries.length,
        windowEnquiries: filteredEnquiries.length,
        totalWishlists,
        totalBagAdditions: totalBagEnquiries,
        totalViews,
        windowVisits: filteredEvents.length,
        activeOffers: offers.filter((o) => o.is_active).length,
        lowStockCount: products.filter((p) => p.stock_status === "low_stock").length,
        outOfStockCount: products.filter((p) => p.stock_status === "out_of_stock").length,
      },
      timeline,
      devices: Array.from(deviceCounts.entries()).map(([device, count]) => ({ device, count })),
      topViewed,
      topWishlisted,
      topEnquired,
      categoryBreakdown,
      dataNote:
        "All metrics reflect real records stored in Supabase PostgreSQL. No sales or online revenue figures are generated because this is a catalogue & WhatsApp enquiry website.",
    });
  } catch (err) {
    console.error("GET /api/admin/analytics error:", err);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
