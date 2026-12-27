"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Download, Loader2, PackageCheck, Save } from "lucide-react";
import { getStockMeta } from "@/lib/utils";
import { exportRowsToCsv } from "./csv";

interface InventoryData {
  summary: { totalProducts: number; totalUnits: number; inStock: number; lowStock: number; outOfStock: number };
  products: Array<{
    id: number;
    name: string;
    category_slug: string;
    category_name: string;
    stock_status: "in_stock" | "low_stock" | "out_of_stock";
    stock_count: number;
    sizes: string[];
    colors: Array<{ name: string; hex: string }>;
    price: number;
  }>;
  byCategory: Array<{ category: string; items: number; stock: number; low: number; out: number }>;
  bySize: Array<{ size: string; products: number }>;
  byColor: Array<{ name: string; hex: string; products: number; stock: number }>;
  adjustments: Array<{
    id: number;
    product_name: string;
    previous_stock: number;
    new_stock: number;
    delta: number;
    reason: string;
    actor_name: string;
    created_at: string;
  }>;
  historyReady: boolean;
}

export function InventoryTab({
  onToast,
  onInventoryChanged,
}: {
  onToast: (text: string, tone?: "gold" | "emerald" | "rose") => void;
  onInventoryChanged: () => void;
}) {
  const [data, setData] = useState<InventoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"items" | "category" | "size" | "color" | "history">("items");
  const [filter, setFilter] = useState<"all" | "low_stock" | "out_of_stock">("all");
  const [editId, setEditId] = useState<number | null>(null);
  const [editStock, setEditStock] = useState("0");
  const [editReason, setEditReason] = useState("Showroom recount");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory");
      if (!res.ok) {
        onToast("Could not load inventory.", "rose");
        return;
      }
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const saveAdjust = async (productId: number) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          new_stock: Math.max(0, Number(editStock) || 0),
          reason: editReason.trim() || "Manual adjustment",
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        onToast(j.error || "Failed to update stock.", "rose");
        return;
      }
      onToast("Stock adjusted and logged", "emerald");
      setEditId(null);
      await load();
      onInventoryChanged();
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center p-10 text-sm text-[#d4af37]">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading live inventory...
      </div>
    );
  }
  if (!data) return null;

  const filteredProducts = data.products.filter((p) =>
    filter === "all" ? true : p.stock_status === filter
  );

  const exportInventory = () => {
    exportRowsToCsv(
      ["ID", "Product", "Category", "Stock Status", "Units", "Sizes", "Colours"],
      data.products.map((p) => [
        p.id,
        p.name,
        p.category_name,
        p.stock_status,
        p.stock_count,
        p.sizes.join(" | "),
        p.colors.map((c) => c.name).join(" | "),
      ]),
      `vsr-inventory-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        {[
          { label: "Styles", value: data.summary.totalProducts, tone: "text-[#f1d78a]" },
          { label: "Total Units", value: data.summary.totalUnits, tone: "text-[#faf7f0]" },
          { label: "In Stock", value: data.summary.inStock, tone: "text-emerald-300" },
          { label: "Low Stock", value: data.summary.lowStock, tone: "text-amber-300" },
          { label: "Out of Stock", value: data.summary.outOfStock, tone: "text-rose-300" },
        ].map((c) => (
          <div key={c.label} className="glass-panel rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#9b9486]">{c.label}</p>
            <p className={`mt-1.5 font-display text-2xl ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["items", "Stock List"],
              ["category", "By Category"],
              ["size", "By Size"],
              ["color", "By Colour"],
              ["history", "Adjustment History"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer ${
                view === id
                  ? "bg-[#d4af37] text-[#09090b]"
                  : "border border-[#d4af37]/25 text-[#d6cfc0] hover:border-[#d4af37]/60"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={exportInventory}
          className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.12em] cursor-pointer w-fit"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      {view === "items" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["all", "low_stock", "out_of_stock"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-[11px] cursor-pointer ${
                  filter === f
                    ? "border border-[#d4af37] bg-[#d4af37]/15 text-[#f1d78a]"
                    : "border border-white/10 text-[#9e9788]"
                }`}
              >
                {f === "all" ? "All Items" : f === "low_stock" ? "Low Stock Only" : "Out of Stock Only"}
              </button>
            ))}
          </div>

          <div className="glass-panel rounded-2xl overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#d4af37]/20 text-[10px] uppercase tracking-[0.16em] text-[#d4af37]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Units</th>
                  <th className="px-4 py-3 text-right">Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-[#d6cfc0]">
                {filteredProducts.map((p) => {
                  const st = getStockMeta(p.stock_status);
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium text-[#faf7f0]">{p.name}</td>
                      <td className="px-4 py-3">{p.category_name}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            st.tone === "emerald"
                              ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                              : st.tone === "amber"
                              ? "border-amber-400/35 bg-amber-500/15 text-amber-200"
                              : "border-rose-400/35 bg-rose-500/15 text-rose-200"
                          }`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#f1d78a]">{p.stock_count}</td>
                      <td className="px-4 py-3 text-right">
                        {editId === p.id ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <input
                              type="number"
                              min={0}
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                              className="w-16 rounded-lg border border-[#d4af37]/35 bg-[#0f0f13] px-2 py-1 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              placeholder="Reason"
                              className="w-36 rounded-lg border border-[#d4af37]/35 bg-[#0f0f13] px-2 py-1 text-xs text-white"
                            />
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => saveAdjust(p.id)}
                              className="btn-gold-shimmer inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] uppercase cursor-pointer"
                            >
                              <Save className="h-3 w-3" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditId(null)}
                              className="text-[11px] text-[#9b9486] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditId(p.id);
                              setEditStock(String(p.stock_count));
                            }}
                            className="rounded-full border border-[#d4af37]/30 px-3 py-1 text-[10px] font-semibold uppercase text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
                          >
                            Adjust Stock
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === "category" && (
        <div className="glass-panel rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-xs">
            <thead className="border-b border-[#d4af37]/20 text-[10px] uppercase tracking-[0.16em] text-[#d4af37]">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Styles</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3">Low</th>
                <th className="px-4 py-3">Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-[#d6cfc0]">
              {data.byCategory.map((c) => (
                <tr key={c.category}>
                  <td className="px-4 py-3 font-medium text-[#faf7f0]">{c.category}</td>
                  <td className="px-4 py-3">{c.items}</td>
                  <td className="px-4 py-3 text-[#f1d78a] font-semibold">{c.stock}</td>
                  <td className="px-4 py-3 text-amber-300">{c.low}</td>
                  <td className="px-4 py-3 text-rose-300">{c.out}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "size" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {data.bySize.map((s) => (
            <div key={s.size} className="glass-panel rounded-2xl p-4 text-center">
              <p className="font-display text-lg text-[#f1d78a]">{s.size}</p>
              <p className="text-[11px] text-[#a5a095] mt-1">{s.products} style(s)</p>
            </div>
          ))}
        </div>
      )}

      {view === "color" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {data.byColor.map((c) => (
            <div key={c.name} className="glass-panel rounded-2xl p-4 flex items-center gap-3">
              <span
                className="h-7 w-7 rounded-full border border-white/25 shrink-0"
                style={{ backgroundColor: c.hex }}
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#faf7f0] truncate">{c.name}</p>
                <p className="text-[11px] text-[#a5a095]">
                  {c.products} style(s) • {c.stock} units
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === "history" && (
        <div className="space-y-3">
          {!data.historyReady && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-100">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
              <p>
                Run <code className="rounded bg-black/40 px-1.5 py-0.5">supabase/migrations/007_advanced_admin.sql</code> in Supabase SQL Editor to persist full stock adjustment history.
              </p>
            </div>
          )}
          {data.adjustments.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-xs text-[#a5a095]">
              <PackageCheck className="h-6 w-6 mx-auto mb-2 text-[#d4af37]/70" />
              No stock adjustments logged yet.
            </div>
          ) : (
            <div className="glass-panel rounded-2xl divide-y divide-white/5">
              {data.adjustments.map((a) => (
                <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-[#faf7f0]">
                      {a.product_name}{" "}
                      <span className={a.delta >= 0 ? "text-emerald-300" : "text-rose-300"}>
                        ({a.previous_stock} → {a.new_stock})
                      </span>
                    </p>
                    <p className="text-[#a5a095]">{a.reason} • by {a.actor_name}</p>
                  </div>
                  <span className="text-[11px] text-[#8f897d]">
                    {new Date(a.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
