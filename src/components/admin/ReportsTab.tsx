"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, Loader2, Printer } from "lucide-react";
import { exportRowsToCsv, exportRowsToExcel } from "./csv";

interface ReportPayload {
  title: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  note: string;
}

const REPORT_TYPES = [
  { id: "products", label: "Product Performance" },
  { id: "engagement", label: "Customer Engagement" },
  { id: "enquiries", label: "Enquiry Conversion" },
  { id: "inventory", label: "Inventory Report" },
  { id: "categories", label: "Popular Categories" },
] as const;

export function ReportsTab({
  onToast,
}: {
  onToast: (text: string, tone?: "gold" | "emerald" | "rose") => void;
}) {
  const [type, setType] = useState<(typeof REPORT_TYPES)[number]["id"]>("products");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ReportPayload | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ type });
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await fetch(`/api/admin/reports?${qs.toString()}`);
      if (!res.ok) {
        onToast("Could not generate report.", "rose");
        return;
      }
      setReport(await res.json());
    } finally {
      setLoading(false);
    }
  }, [type, from, to, onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const dateTag = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-4 print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl text-gold-gradient">Admin Reports</h2>
            <p className="text-xs text-[#a5a095]">
              Export real catalogue, enquiry &amp; inventory data — no fabricated sales or online revenue.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!report}
              onClick={() =>
                report &&
                exportRowsToCsv(report.headers, report.rows, `vsr-${type}-${dateTag}.csv`)
              }
              className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              type="button"
              disabled={!report}
              onClick={() =>
                report &&
                exportRowsToExcel(
                  report.title,
                  report.headers,
                  report.rows,
                  `vsr-${type}-${dateTag}.xls`
                )
              }
              className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {REPORT_TYPES.map((rt) => (
              <button
                key={rt.id}
                type="button"
                onClick={() => setType(rt.id)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer ${
                  type === rt.id
                    ? "bg-[#d4af37] text-[#09090b]"
                    : "border border-[#d4af37]/25 text-[#d6cfc0] hover:border-[#d4af37]/60"
                }`}
              >
                {rt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-[#d4af37]/30 bg-[#0f0f13] px-2.5 py-1.5 text-white"
            />
            <span className="text-[#9b9486]">to</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-[#d4af37]/30 bg-[#0f0f13] px-2.5 py-1.5 text-white"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-10 text-sm text-[#d4af37]">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Generating report...
        </div>
      ) : report ? (
        <div className="glass-panel rounded-2xl p-5 space-y-4 overflow-x-auto print:bg-white print:text-black print:border-0">
          <div>
            <h3 className="font-display text-lg text-[#f1d78a] print:text-black">{report.title}</h3>
            <p className="text-[11px] text-[#9b9486] print:text-neutral-600">{report.note}</p>
          </div>
          {report.rows.length === 0 ? (
            <p className="text-xs text-[#a5a095] py-6 text-center">No rows in this report window.</p>
          ) : (
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-[#d4af37]/25 text-[10px] uppercase tracking-[0.14em] text-[#d4af37] print:text-black">
                <tr>
                  {report.headers.map((h) => (
                    <th key={h} className="px-3 py-2.5">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-[#d6cfc0] print:text-black">
                {report.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : null}
    </div>
  );
}
