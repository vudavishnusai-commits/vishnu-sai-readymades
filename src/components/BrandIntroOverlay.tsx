"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function BrandIntroOverlay({
  enabled,
  storeName,
}: {
  enabled: boolean;
  storeName: string;
}) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  const isStandalone =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register");

  useEffect(() => {
    if (!enabled || isStandalone) return;
    try {
      const seen = sessionStorage.getItem("vsr_intro_seen");
      if (seen) return;
      const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (prefersReduced || conn?.saveData || conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") return;
      setVisible(true);
      sessionStorage.setItem("vsr_intro_seen", "1");
      const fadeTimer = window.setTimeout(() => setExiting(true), 400);
      const hideTimer = window.setTimeout(() => setVisible(false), 680);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(hideTimer);
      };
    } catch {
      // Ignore storage errors
    }
  }, [enabled, isStandalone]);

  if (!visible || isStandalone) return null;

  const dismiss = () => {
    setExiting(true);
    window.setTimeout(() => setVisible(false), 260);
  };

  return (
    <div
      onClick={dismiss}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#060608] cursor-pointer px-6 text-center transition-opacity duration-400 ease-out ${
        exiting ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      aria-label="Luxury brand introduction"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.16),transparent_58%)]" />
      <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#d4af37]/60 bg-[#0f0d09] shadow-[0_0_60px_-8px_rgba(212,175,55,0.55)] animate-vsr-pop">
        <span className="font-display text-2xl font-semibold tracking-[0.14em] text-gold-gradient">
          VS
        </span>
      </div>
      <p className="font-display text-xl sm:text-3xl tracking-[0.3em] text-gold-gradient uppercase animate-vsr-rise">
        {storeName}
      </p>
      <div className="mt-4 h-px w-40 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent origin-center animate-vsr-line" />
      <p className="mt-3 text-xs tracking-[0.28em] uppercase text-[#c8bea8] animate-vsr-fade">
        Ongole • Style That Defines You.
      </p>
      <span className="absolute bottom-24 sm:bottom-8 text-[11px] tracking-[0.22em] uppercase text-[#8f8878]">
        Tap to enter
      </span>
    </div>
  );
}
