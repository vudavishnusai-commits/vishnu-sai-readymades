"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error:", error);
    fetch("/api/errors/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "route-error",
        route: typeof window !== "undefined" ? window.location.pathname : "/",
        message: error.message || "Unexpected route error",
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <div className="flex min-h-[70dvh] items-center justify-center px-4 py-24">
      <div className="glass-panel w-full max-w-md rounded-3xl border-[#d4af37]/30 p-8 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/12 text-amber-300">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl text-gold-gradient">Something Went Wrong</h1>
        <p className="text-sm text-[#b4ab98] leading-relaxed">
          We couldn&apos;t load this page right now. Please check your connection and try again.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-gold-shimmer flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" /> Try Again
          </button>
          <Link
            href="/"
            className="btn-outline-gold flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em]"
          >
            <Home className="h-4 w-4" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}
