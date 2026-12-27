"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useStore } from "./StoreProvider";
import { buildGeneralStoreMessage } from "@/lib/utils";

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const { settings, triggerWhatsApp, perfProfile } = useStore();

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register")
  )
    return null;

  return (
    <button
      type="button"
      onClick={() =>
        triggerWhatsApp({
          title: `WhatsApp ${settings.store_name}`,
          message: buildGeneralStoreMessage(settings, "general"),
          enquiry: {
            product_name: "General Store Enquiry",
            enquiry_type: "whatsapp_product",
            quantity: 1,
            estimated_total: 0,
          },
        })
      }
      aria-label="Enquire on WhatsApp"
      className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 sm:right-5 lg:bottom-6 lg:right-6 z-40 group flex items-center gap-2 rounded-full border border-[#d4af37]/60 bg-gradient-to-br from-[#1d3b2c] via-[#13291f] to-[#0d1c15] p-3 lg:px-4 lg:py-3 text-[#f6f1e4] shadow-[0_14px_34px_rgba(0,0,0,0.65),0_0_24px_-6px_rgba(212,175,55,0.4)] hover:scale-105 hover:border-[#f1d78a] transition-all cursor-pointer touch-press ${
        perfProfile.reducedMotion || perfProfile.quality === "mobile"
          ? ""
          : "animate-pulse-gold"
      }`}
    >
      <MessageCircle className="h-5 w-5 text-[#4ADE80] shrink-0" />
      <span className="hidden lg:inline text-xs font-semibold uppercase tracking-[0.12em] text-[#f3dc94]">
        WhatsApp
      </span>
    </button>
  );
}
