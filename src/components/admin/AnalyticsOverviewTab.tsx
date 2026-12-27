"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Eye,
  FolderKanban,
  Heart,
  Loader2,
  MessageCircle,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { GoldBarList, GoldTimelineChart, type TimelinePoint } from "./AdminCharts";

interface AnalyticsResponse {
  range: string;
  granularity: string;
  kpis: {
    totalProducts: number;
    totalCollections: number;
    totalCustomers: number;
    totalEnquiries: number;
    windowEnquiries: number;
    totalWishlists: number;
    totalBagAdditions: number;
    totalViews: number;
    windowVisits: number;
    activeOffers: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  timeline: TimelinePoint[];
  devices: Array<{ device: string; count: number }>;
  topViewed: Array<{ id: number; name: string; category: string; value: number }>;
  topWishlisted: Array<{ id: number; name: string; category: string; value: number }>;
  topEnquired: Array<{ id: number; name: string; category: string; value: number }>;
  categoryBreakdown: Array<{ name: string; slug: string; products: number; enquiries: number; views: number; stock: number }>;
  dataNote: string;
}

export function AnalyticsOverviewTab() {
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "365d" | "all" | "custom">("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ range });
      if (range === "custom" && from) qs.set("from", from);
      if (range === "custom" && to) qs.set("to", to);
      const res = await fetch(`/api/admin/analytics?${qs.toString()}`);
      if (!res.ok) {
        setError("Could not load live analytics.");
        return;
      }
      setData(await res.json());
    } catch {
      setError("Network error while loading analytics.");
    } finally {
      setLoading(false);
    }
  }, [range, from, to]);

  useEffect(() => {
    if (range === "custom" && (!from || !to)) return;
    load();
  }, [load, range, from, to]);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-28 rounded-2xl skeleton-gold" />
        ))}
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-sm text-rose-200 border border-rose-400/30">
        {error}
      </div>
    );
  }

  if (!data) return null;
  const k = data.kpis;
  const kpiCards = [
    { label: "Total Products", value: k.totalProducts, icon: Package, tone: "text-[#f1d78a]" },
    { label: "Collections", value: k.totalCollections, icon: FolderKanban, tone: "text-[#e8d39f]" },
    { label: "Registered Customers", value: k.totalCustomers, icon: Users, tone: "text-sky-300" },
    { label: "Total Enquiries", value: k.totalEnquiries, sub: `${k.windowEnquiries} in range`, icon: MessageCircle, tone: "text-emerald-300" },
    { label: "Wishlist Additions", value: k.totalWishlists, icon: Heart, tone: "text-rose-300" },
    { label: "Bag Enquiries", value: k.totalBagAdditions, sub: `${k.totalViews} product views`, icon: ShoppingBag, tone: "text-amber-200" },
  ];

  return (
    <div className="space-y-6">
      {/* Date Range Controls */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-lg text-[#f1d78a]">Live Store Analytics</h2>
          <p className="text-[11px] text-[#9e9788]">
            {k.windowVisits} tracked event(s) &amp; {k.windowEnquiries} enquiry(ies) in selected range ({data.granularity} view)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["7d", "30d", "90d", "365d", "all", "custom"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-all cursor-pointer ${
                range === r
                  ? "bg-[#d4af37] text-[#09090b]"
                  : "border border-[#d4af37]/25 text-[#d6cfc0] hover:border-[#d4af37]/60"
              }`}
            >
              {r === "all" ? "All Time" : r === "custom" ? "Custom" : r.toUpperCase()}
            </button>
          ))}
          {range === "custom" && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-lg border border-[#d4af37]/30 bg-[#0f0f13] px-2.5 py-1 text-xs text-white"
              />
              <span className="text-xs text-[#9b9486]">to</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-lg border border-[#d4af37]/30 bg-[#0f0f13] px-2.5 py-1 text-xs text-white"
              />
            </div>
          )}
          {loading && <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" />}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="glass-panel rounded-2xl p-5 border border-[#d4af37]/20 hover:border-[#d4af37]/45 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.18em] text-[#a59d8d]">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 ${card.tone}`} />
              </div>
              <p className={`mt-2.5 font-display text-3xl ${card.tone}`}>
                {card.value.toLocaleString("en-IN")}
              </p>
              {card.sub && <p className="mt-1 text-[11px] text-[#9b9486]">{card.sub}</p>}
            </div>
          );
        })}
      </div>

      {/* Stock Warning Strip */}
      {(k.lowStockCount > 0 || k.outOfStockCount > 0) && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            Inventory Alert: <strong>{k.lowStockCount}</strong> low-stock and{" "}
            <strong>{k.outOfStockCount}</strong> out-of-stock product(s). Review them in the{" "}
            <strong>Inventory</strong> tab.
          </span>
        </div>
      )}

      {/* Interactive Timeline Chart */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base sm:text-lg text-[#faf7f0]">
            Visitor &amp; Enquiry Trend
          </h3>
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#9b9486]">
            {data.granularity}ly buckets
          </span>
        </div>
        <GoldTimelineChart data={data.timeline} />
      </div>

      {/* Top Products Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="inline-flex items-center gap-2 font-display text-sm uppercase tracking-[0.14em] text-[#f1d78a]">
            <Eye className="h-4 w-4" /> Most Viewed
          </h3>
          <GoldBarList items={data.topViewed.map((p) => ({ label: p.name, value: p.value }))} />
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="inline-flex items-center gap-2 font-display text-sm uppercase tracking-[0.14em] text-rose-300">
            <Heart className="h-4 w-4" /> Most Wishlisted
          </h3>
          <GoldBarList items={data.topWishlisted.map((p) => ({ label: p.name, value: p.value }))} />
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="inline-flex items-center gap-2 font-display text-sm uppercase tracking-[0.14em] text-emerald-300">
            <MessageCircle className="h-4 w-4" /> Most Enquired
          </h3>
          <GoldBarList items={data.topEnquired.map((p) => ({ label: p.name, value: p.value }))} />
        </div>
      </div>

      {/* Category & Device Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#f1d78a]">
            Category Performance
          </h3>
          <GoldBarList
            items={data.categoryBreakdown.map((c) => ({
              label: c.name,
              value: c.enquiries,
              sublabel: `${c.products} styles • ${c.views} views`,
            }))}
            unit="enq"
          />
        </div>
        <div className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#f1d78a]">
            Visitor Devices
          </h3>
          <GoldBarList
            items={data.devices.map((d) => ({
              label: d.device.charAt(0).toUpperCase() + d.device.slice(1),
              value: d.count,
            }))}
          />
        </div>
      </div>

      <p className="text-[11px] text-[#8f897d]">{data.dataNote}</p>
    </div>
  );
}
