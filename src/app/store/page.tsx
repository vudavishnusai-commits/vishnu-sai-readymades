"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Settings,
  Store,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { AppointmentRequestCard } from "@/components/AppointmentRequestCard";
import {
  buildGeneralStoreMessage,
  cleanPhoneDigits,
  getDirectionsHref,
  isGoogleMapsEmbedUrl,
  isPlaceholderValue,
} from "@/lib/utils";

export default function StorePage() {
  const { settings, triggerWhatsApp, logEnquiry } = useStore();
  const [showroomImg, setShowroomImg] = useState(
    "https://qdkfhqpalzedbszqfoxs.supabase.co/storage/v1/object/public/product-images/store-interior.jpg"
  );
  const phoneDigits = cleanPhoneDigits(settings.phone_raw || settings.phone_display);
  const hasRealPhone = phoneDigits.length >= 10 && !isPlaceholderValue(settings.phone_display);
  const hasPlaceholder =
    isPlaceholderValue(settings.address_line1) ||
    isPlaceholderValue(settings.opening_hours) ||
    isPlaceholderValue(settings.phone_display) ||
    isPlaceholderValue(settings.whatsapp_raw);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
      <div className="mb-10 border-b border-[#d4af37]/20 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
          Physical Showroom • {settings.city}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl text-gold-gradient">
          Visit {settings.store_name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#a8a194]">
          Experience luxury fabrics in person, enjoy personalized fitting advice, and explore our full seasonal catalog in {settings.city}, {settings.state}, {settings.country}.
        </p>
      </div>

      {hasPlaceholder && (
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-5 py-4 text-xs sm:text-sm text-amber-100">
          <div className="flex items-start gap-2.5">
            <Settings className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Exact showroom address, opening hours, phone, and WhatsApp details will be updated shortly.
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Details Card */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d4af37]/45 bg-[#d4af37]/12 text-[#f1d78a]">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl text-[#faf7f0]">{settings.store_name}</h2>
              <p className="text-xs text-[#b5ab96]">
                {settings.city}, {settings.state}, {settings.country}
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm border-y border-white/10 py-6">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Store Address</p>
                <p className="mt-1 text-[#eee6d6]">{settings.address_line1}</p>
                {settings.address_line2 && (
                  <p className="text-[#c5bca8]">{settings.address_line2}</p>
                )}
                {settings.landmark && (
                  <p className="text-xs text-[#a5a095]">{settings.landmark}</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Opening Hours</p>
                <p className="mt-1 text-[#eee6d6]">{settings.opening_hours}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Contact Number</p>
                <p className="mt-1 text-[#eee6d6]">{settings.phone_display}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#d4af37]">Email</p>
                <p className="mt-1 text-[#eee6d6]">{settings.email}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                triggerWhatsApp({
                  title: `Plan Your Visit — ${settings.store_name}`,
                  message: buildGeneralStoreMessage(settings, "visit"),
                  enquiry: {
                    product_name: "Store Page WhatsApp Enquiry",
                    enquiry_type: "store_visit",
                  },
                })
              }
              className="btn-gold-shimmer flex items-center justify-center gap-2 rounded-xl py-3.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp Store
            </button>

            {hasRealPhone ? (
              <a
                href={`tel:+${phoneDigits.length === 10 ? "91" : ""}${phoneDigits}`}
                onClick={() =>
                  logEnquiry({
                    product_name: "Store Page Call Now",
                    enquiry_type: "phone_call",
                  })
                }
                className="btn-outline-gold flex items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-semibold uppercase tracking-[0.14em]"
              >
                <Phone className="h-4 w-4" /> Call Now
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  triggerWhatsApp({
                    title: "Request Callback / Contact Number",
                    message: buildGeneralStoreMessage(settings, "general"),
                    enquiry: {
                      product_name: "Store Page Contact Enquiry",
                      enquiry_type: "phone_call",
                    },
                  })
                }
                className="btn-outline-gold flex items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                <Phone className="h-4 w-4" /> Call Enquiry
              </button>
            )}

            <a
              href={settings.maps_directions_url || "https://www.google.com/maps/search/?api=1&query=Ongole,+Andhra+Pradesh,+India"}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:col-span-2 flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/30 bg-white/[0.04] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#f1d78a] hover:bg-[#d4af37]/12 transition-colors"
            >
              Get Directions <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Showroom Image + Google Map */}
        <div className="lg:col-span-7 space-y-6">
          <div className="relative h-64 sm:h-72 overflow-hidden rounded-3xl border border-[#d4af37]/30">
            <Image
              src={showroomImg}
              alt="Vishnu Sai Readymades Ongole Showroom"
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              quality={72}
              className="object-cover"
              onError={() => setShowroomImg("/images/store-interior.jpg")}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070707]/85 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-6">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#f1d78a]">
                Flagship Showroom
              </p>
              <p className="font-display text-2xl text-[#faf7f0]">
                Ongole, Andhra Pradesh
              </p>
            </div>
          </div>

          <div className="relative min-h-[320px] overflow-hidden rounded-3xl border border-[#d4af37]/30 bg-[#0d0d11]">
            {isGoogleMapsEmbedUrl(settings.maps_embed_url) ? (
              <iframe
                src={settings.maps_embed_url}
                title="Vishnu Sai Readymades Google Map"
                className="h-full min-h-[340px] w-full border-0 grayscale-[25%]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="flex min-h-[340px] flex-col items-center justify-center p-8 text-center">
                <MapPin className="h-9 w-9 text-[#d4af37]" />
                <h3 className="mt-3 font-display text-xl text-[#faf7f0]">
                  Showroom Directions Ready
                </h3>
                <p className="mt-2 max-w-md text-xs sm:text-sm text-[#b4ab98] leading-relaxed">
                  Open our verified showroom location directly in Google Maps for turn-by-turn directions.
                </p>
                <a
                  href={getDirectionsHref(settings.maps_directions_url, settings.maps_embed_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-shimmer mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.14em]"
                >
                  Open Google Maps Directions <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Showroom & Personal Fitting Appointment Request (WhatsApp) */}
      <AppointmentRequestCard />
    </div>
  );
}
