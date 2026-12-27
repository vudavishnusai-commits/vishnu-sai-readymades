"use client";

import React, { useState } from "react";
import { AlertTriangle, Bell, CheckCheck, Info, X } from "lucide-react";

export interface AdminNotificationItem {
  key: string;
  type: "stock" | "enquiry" | "customer" | "offer";
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

export function NotificationsPanel({
  open,
  notifications,
  onClose,
  onMarkRead,
}: {
  open: boolean;
  notifications: AdminNotificationItem[];
  onClose: () => void;
  onMarkRead: (keys: string[]) => void;
}) {
  const [filter, setFilter] = useState<"all" | "stock" | "enquiry" | "offer">("all");
  if (!open) return null;

  const list = notifications.filter((n) => (filter === "all" ? true : n.type === filter));
  const unreadKeys = notifications.filter((n) => !n.is_read).map((n) => n.key);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-sm flex justify-end"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full border-l border-[#d4af37]/30 bg-[#0a0a0d] flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#d4af37]" />
            <h2 className="font-display text-base uppercase tracking-[0.12em] text-[#f8f5ee]">
              Notifications
            </h2>
            {unreadKeys.length > 0 && (
              <span className="rounded-full bg-[#d4af37] px-2 py-0.5 text-[10px] font-bold text-[#09090b]">
                {unreadKeys.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadKeys.length > 0 && (
              <button
                type="button"
                onClick={() => onMarkRead(unreadKeys)}
                className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/30 px-2.5 py-1 text-[10px] text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
              >
                <CheckCheck className="h-3 w-3" /> Read All
              </button>
            )}
            <button
              type="button"
              aria-label="Close notifications"
              onClick={onClose}
              className="rounded-full border border-white/15 p-1.5 text-[#f1d78a] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex gap-1.5 px-5 py-3 border-b border-white/5">
          {(["all", "stock", "enquiry", "offer"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer ${
                filter === f
                  ? "bg-[#d4af37] text-[#09090b]"
                  : "border border-white/15 text-[#a5a095]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {list.length === 0 ? (
            <p className="text-center text-xs text-[#9b9486] py-10">No notifications in this filter.</p>
          ) : (
            list.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => !n.is_read && onMarkRead([n.key])}
                className={`w-full text-left rounded-2xl border p-3.5 transition-colors cursor-pointer ${
                  n.is_read
                    ? "border-white/10 bg-white/[0.02] opacity-70"
                    : n.severity === "critical"
                    ? "border-rose-400/40 bg-rose-500/10"
                    : n.severity === "warning"
                    ? "border-amber-400/40 bg-amber-500/10"
                    : "border-[#d4af37]/30 bg-[#141418]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {n.severity === "info" ? (
                    <Info className="h-4 w-4 text-[#d4af37] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        n.severity === "critical" ? "text-rose-300" : "text-amber-300"
                      }`}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#faf7f0]">{n.title}</p>
                    <p className="text-[11px] text-[#b7b0a2] mt-0.5">{n.message}</p>
                    <p className="text-[10px] text-[#8f897d] mt-1">
                      {new Date(n.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
