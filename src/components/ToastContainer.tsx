"use client";

import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { useStore } from "./StoreProvider";

export function ToastContainer() {
  const { toasts, dismissToast, bagDrawerOpen } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className={`fixed z-[90] flex flex-col gap-2 max-w-[90vw] sm:max-w-sm pointer-events-none transition-all duration-200 ${
        bagDrawerOpen
          ? "bottom-5 left-4 right-4 sm:bottom-auto sm:left-auto sm:top-20 sm:right-[29.5rem]"
          : "top-20 right-4"
      }`}
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#d4af37]/35 bg-[#101014]/96 px-4 py-3 text-sm text-[#f8f5ee] shadow-[0_16px_40px_rgba(0,0,0,0.6)] animate-vsr-toast"
        >
          {toast.tone === "emerald" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : toast.tone === "rose" ? (
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-[#d4af37] shrink-0" />
          )}
          <span className="flex-1 text-xs sm:text-sm leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-[#9e988c] hover:text-[#f8f5ee] cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
