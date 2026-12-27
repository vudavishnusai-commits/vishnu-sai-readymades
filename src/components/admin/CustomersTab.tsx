"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Search, ShieldCheck, UserCheck, UserX } from "lucide-react";

interface CustomerRow {
  id: string;
  email: string;
  full_name: string;
  provider: string;
  role: string;
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  wishlist_alerts: number;
  enquiries_count: number;
}

export function CustomersTab({
  onToast,
}: {
  onToast: (text: string, tone?: "gold" | "emerald" | "rose") => void;
}) {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status });
      if (q.trim()) qs.set("q", q.trim());
      const res = await fetch(`/api/admin/customers?${qs.toString()}`);
      if (!res.ok) {
        onToast("Could not load customers (owner access required).", "rose");
        return;
      }
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch {
      onToast("Network error while loading customers.", "rose");
    } finally {
      setLoading(false);
    }
  }, [q, status, onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (c: CustomerRow) => {
    const verb = c.is_active ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${verb} ${c.full_name} (${c.email})?`)) return;
    setBusyId(c.id);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: c.id, active: !c.is_active }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(data.error || "Failed to update customer status.", "rose");
        return;
      }
      onToast(`Account ${!c.is_active ? "activated" : "deactivated"}`, "emerald");
      load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl text-gold-gradient">Registered Customers</h2>
          <p className="text-xs text-[#a5a095]">
            {customers.length} account(s) • Passwords &amp; secrets are never displayed
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#d4af37] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or email..."
              className="rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] pl-9 pr-3 py-2 text-xs text-white focus:border-[#f1d78a] focus:outline-none w-52"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3 py-2 text-xs text-white"
          >
            <option value="all">All Accounts</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-10 text-sm text-[#d4af37]">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading customers...
        </div>
      ) : customers.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#a5a095]">
          No customer accounts found.
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#d4af37]/20 text-[10px] uppercase tracking-[0.16em] text-[#d4af37]">
              <tr>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Provider</th>
                <th className="px-4 py-3.5">Registered</th>
                <th className="px-4 py-3.5">Last Sign-In</th>
                <th className="px-4 py-3.5">Activity</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-[#d6cfc0]">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[#faf7f0] flex items-center gap-1.5">
                      {c.full_name}
                      {c.role === "owner" && (
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#f1d78a]">
                          <ShieldCheck className="h-2.5 w-2.5" /> Owner
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#9b9486]">{c.email}</p>
                  </td>
                  <td className="px-4 py-3.5 capitalize">{c.provider}</td>
                  <td className="px-4 py-3.5">
                    {c.created_at ? new Date(c.created_at).toLocaleDateString("en-IN") : "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    {c.last_sign_in_at
                      ? new Date(c.last_sign_in_at).toLocaleString("en-IN")
                      : "Never"}
                  </td>
                  <td className="px-4 py-3.5">
                    {c.enquiries_count} enquiries • {c.wishlist_alerts} alerts
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        c.is_active
                          ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                          : "border border-rose-400/40 bg-rose-500/15 text-rose-200"
                      }`}
                    >
                      {c.is_active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {c.role === "owner" ? (
                      <span className="text-[11px] text-[#9b9486]">Protected</span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => toggleActive(c)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/30 px-3 py-1 text-[10px] font-semibold uppercase text-[#f1d78a] hover:bg-[#d4af37]/10 disabled:opacity-50 cursor-pointer"
                      >
                        {c.is_active ? (
                          <>
                            <UserX className="h-3 w-3" /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3 w-3" /> Activate
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
