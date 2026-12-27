"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Download,
  Loader2,
  MessageCircle,
  Search,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { exportRowsToCsv } from "./csv";

interface EnquiryRow {
  id: number;
  product_id: number | null;
  product_name: string;
  enquiry_type: string;
  selected_size: string | null;
  selected_color: string | null;
  quantity: number;
  estimated_total: number;
  customer_note: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  status: "new" | "contacted" | "interested" | "completed" | "closed";
  admin_notes: string;
  created_at: string;
}

const STATUS_OPTIONS = ["new", "contacted", "interested", "completed", "closed"] as const;
const STATUS_STYLE: Record<string, string> = {
  new: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  contacted: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  interested: "border-[#d4af37]/50 bg-[#d4af37]/15 text-[#f1d78a]",
  completed: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  closed: "border-white/20 bg-white/10 text-[#b7b0a2]",
};

export function EnquiriesTab({
  onToast,
}: {
  onToast: (text: string, tone?: "gold" | "emerald" | "rose") => void;
}) {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [extendedReady, setExtendedReady] = useState(true);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        status: statusFilter,
      });
      if (q.trim()) qs.set("q", q.trim());
      const res = await fetch(`/api/admin/enquiries?${qs.toString()}`);
      if (!res.ok) {
        onToast("Could not load enquiries.", "rose");
        return;
      }
      const data = await res.json();
      setEnquiries(data.enquiries || []);
      setTotal(Number(data.total || 0));
      setExtendedReady(Boolean(data.extendedReady));
    } catch {
      onToast("Network error while loading enquiries.", "rose");
    } finally {
      setLoading(false);
    }
  }, [page, q, statusFilter, onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateEnquiry = async (id: number, patch: Record<string, unknown>) => {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onToast(data.error || "Could not update enquiry.", "rose");
      return;
    }
    onToast("Enquiry updated", "emerald");
    setEditingNoteId(null);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(`Delete enquiry #${id}?`)) return;
    const res = await fetch(`/api/admin/enquiries?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      onToast("Enquiry deleted", "gold");
      load();
    } else {
      onToast("Failed to delete enquiry", "rose");
    }
  };

  const exportCsv = () => {
    exportRowsToCsv(
      ["ID", "Date", "Customer", "Phone", "Product", "Type", "Size", "Colour", "Qty", "Est. Total (INR)", "Status", "Customer Note", "Admin Notes"],
      enquiries.map((e) => [
        e.id,
        e.created_at,
        e.customer_name || "",
        e.customer_phone || "",
        e.product_name,
        e.enquiry_type,
        e.selected_size || "",
        e.selected_color || "",
        e.quantity,
        e.estimated_total,
        e.status,
        e.customer_note || "",
        e.admin_notes || "",
      ]),
      `vsr-enquiries-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-xl text-gold-gradient">Customer Enquiries</h2>
          <p className="text-xs text-[#a5a095]">{total} total matching enquiry(ies)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#d4af37] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search product, note, phone..."
              className="rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] pl-9 pr-3 py-2 text-xs text-white focus:border-[#f1d78a] focus:outline-none w-56"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3 py-2 text-xs text-white focus:border-[#f1d78a] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="btn-outline-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {!extendedReady && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <p>
            Run <code className="rounded bg-black/40 px-1.5 py-0.5">supabase/migrations/007_advanced_admin.sql</code> in Supabase SQL Editor to enable saving enquiry statuses and admin notes. Viewing and exporting enquiries works right now.
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center p-10 text-sm text-[#d4af37]">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading enquiries...
        </div>
      ) : enquiries.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#a5a095]">
          No customer enquiries match your filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((e) => {
            const waDigits = (e.customer_phone || "").replace(/\D/g, "");
            const waHref =
              waDigits.length >= 10
                ? `https://wa.me/${waDigits.length === 10 ? "91" : ""}${waDigits}?text=${encodeURIComponent(
                    `Hello${e.customer_name ? ` ${e.customer_name}` : ""}, following up from Vishnu Sai Readymades regarding your enquiry for "${e.product_name}".`
                  )}`
                : null;
            return (
              <div key={e.id} className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#faf7f0]">
                        {e.product_name}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                          STATUS_STYLE[e.status] || STATUS_STYLE.new
                        }`}
                      >
                        {e.status}
                      </span>
                      <span className="text-[11px] text-[#9b9486]">
                        #{e.id} • {e.enquiry_type.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#b7b0a2]">
                      {e.selected_size ? `Size: ${e.selected_size} • ` : ""}
                      {e.selected_color ? `Colour: ${e.selected_color} • ` : ""}
                      Qty: {e.quantity} • Est. {formatINR(e.estimated_total)} •{" "}
                      {new Date(e.created_at).toLocaleString("en-IN")}
                    </p>
                    {(e.customer_name || e.customer_phone) && (
                      <p className="mt-1 text-xs text-[#f1d78a]">
                        {e.customer_name || "Customer"}{" "}
                        {e.customer_phone ? `• ${e.customer_phone}` : ""}
                      </p>
                    )}
                    {e.customer_note && (
                      <p className="mt-1 text-xs italic text-[#cec7b8]">
                        Customer note: &ldquo;{e.customer_note}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for enquiry ${e.id}`}
                      value={e.status}
                      onChange={(ev) => updateEnquiry(e.id, { status: ev.target.value })}
                      className="rounded-lg border border-[#d4af37]/30 bg-[#0f0f13] px-2.5 py-1.5 text-[11px] text-white"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/12 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-500/20"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Follow Up
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(e.id)}
                      aria-label={`Delete enquiry ${e.id}`}
                      className="p-1.5 text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Admin Notes */}
                <div className="border-t border-white/10 pt-2.5">
                  {editingNoteId === e.id ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={noteText}
                        onChange={(ev) => setNoteText(ev.target.value)}
                        placeholder="Add internal follow-up note..."
                        className="flex-1 rounded-lg border border-[#d4af37]/30 bg-[#0f0f13] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => updateEnquiry(e.id, { admin_notes: noteText })}
                        className="btn-gold-shimmer rounded-lg px-3.5 py-1.5 text-[11px] uppercase cursor-pointer"
                      >
                        Save Note
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-[11px] text-[#b7b0a2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(e.id);
                        setNoteText(e.admin_notes || "");
                      }}
                      className="text-[11px] text-[#d4af37] hover:underline cursor-pointer"
                    >
                      {e.admin_notes ? `Admin note: ${e.admin_notes} (Edit)` : "+ Add admin note"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-outline-gold rounded-full px-4 py-1.5 text-xs disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-[#b7b0a2]">
            Page {page} of {Math.ceil(total / 20)}
          </span>
          <button
            type="button"
            disabled={page * 20 >= total}
            onClick={() => setPage((p) => p + 1)}
            className="btn-outline-gold rounded-full px-4 py-1.5 text-xs disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
