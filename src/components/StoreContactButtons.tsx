"use client";

import Link from "next/link";
import { ArrowUpRight, MessageCircle, Phone, Store } from "lucide-react";
import { useStore } from "./StoreProvider";
import {
  buildGeneralStoreMessage,
  cleanPhoneDigits,
  isPlaceholderValue,
} from "@/lib/utils";

export function StoreContactButtons() {
  const { settings, triggerWhatsApp, logEnquiry } = useStore();

  const phoneDigits = cleanPhoneDigits(settings.phone_raw || settings.phone_display);
  const hasRealPhone = phoneDigits.length >= 10 && !isPlaceholderValue(settings.phone_display);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
      <button
        type="button"
        onClick={() =>
          triggerWhatsApp({
            title: `WhatsApp ${settings.store_name}`,
            message: buildGeneralStoreMessage(settings, "visit"),
            enquiry: {
              product_name: "Homepage Store Visit Enquiry",
              enquiry_type: "store_visit",
            },
          })
        }
        className="btn-gold-shimmer flex items-center justify-center gap-2 rounded-xl py-3.5 px-4 text-xs uppercase tracking-[0.14em] cursor-pointer"
      >
        <MessageCircle className="h-4 w-4" /> WhatsApp Us
      </button>

      {hasRealPhone ? (
        <a
          href={`tel:+${phoneDigits.length === 10 ? "91" : ""}${phoneDigits}`}
          onClick={() =>
            logEnquiry({
              product_name: "Homepage Call Now",
              enquiry_type: "phone_call",
            })
          }
          className="btn-outline-gold flex items-center justify-center gap-2 rounded-xl py-3.5 px-4 text-xs font-semibold uppercase tracking-[0.14em]"
        >
          <Phone className="h-4 w-4" /> Call Now
        </a>
      ) : (
        <Link
          href="/store"
          className="btn-outline-gold flex items-center justify-center gap-2 rounded-xl py-3.5 px-4 text-xs font-semibold uppercase tracking-[0.14em]"
        >
          <Store className="h-4 w-4" /> Visit Store
        </Link>
      )}

      <a
        href={
          settings.maps_directions_url ||
          "https://www.google.com/maps/search/?api=1&query=Ongole,+Andhra+Pradesh"
        }
        target="_blank"
        rel="noopener noreferrer"
        className="sm:col-span-2 flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#e6d8b5] hover:border-[#d4af37]/60 hover:bg-[#d4af37]/10 transition-all"
      >
        Get Directions on Google Maps <ArrowUpRight className="h-4 w-4" />
      </a>
    </div>
  );
}
