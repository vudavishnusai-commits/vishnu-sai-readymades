"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, MapPin, MessageCircle, Phone, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "./StoreProvider";
import { buildGeneralStoreMessage, cleanPhoneDigits, isPlaceholderValue } from "@/lib/utils";

export function SiteFooter() {
  const pathname = usePathname();
  const { settings, triggerWhatsApp, logEnquiry } = useStore();

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register")
  )
    return null;

  const phoneDigits = cleanPhoneDigits(settings.phone_raw || settings.phone_display);
  const hasPhone = phoneDigits.length >= 10 && !isPlaceholderValue(settings.phone_display);

  return (
    <footer className="relative mt-20 border-t border-[#d4af37]/20 bg-[#060608]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-28 lg:pb-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo idSuffix="ftr" />
            <p className="text-sm leading-relaxed text-[#a8a194] max-w-xs">
              {settings.tagline} Curated luxury menswear, festive traditional couture, and refined kids&apos; wear in {settings.city}, {settings.state}.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/25 bg-[#121216] px-3 py-1.5 text-[11px] text-[#e8d39f]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              In-Store Showroom • WhatsApp Enquiries
            </div>
          </div>

          <div>
            <h3 className="font-display text-xs uppercase tracking-[0.22em] text-[#f1d78a] mb-4">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#b7b0a2]">
              {[
                ["Men's Shirts", "/collections?category=mens-shirts"],
                ["T-Shirts & Polos", "/collections?category=t-shirts"],
                ["Jeans", "/collections?category=jeans"],
                ["Trousers", "/collections?category=trousers"],
                ["Cargo Pants", "/collections?category=cargo-pants"],
                ["Hoodies", "/collections?category=hoodies"],
                ["Jackets & Blazers", "/collections?category=jackets"],
                ["Traditional Wear", "/collections?category=traditional-wear"],
                ["Kids' Wear", "/collections?category=kids-wear"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="hover:text-[#f1d78a] transition-colors inline-flex items-center gap-1"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs uppercase tracking-[0.22em] text-[#f1d78a] mb-4">
              Quick Access
            </h3>
            <ul className="space-y-2.5 text-sm text-[#b7b0a2]">
              <li><Link href="/" className="hover:text-[#f1d78a] transition-colors">Home</Link></li>
              <li><Link href="/collections" className="hover:text-[#f1d78a] transition-colors">All Collections</Link></li>
              <li><Link href="/collections?category=new-arrivals" className="hover:text-[#f1d78a] transition-colors">New Arrivals</Link></li>
              <li><Link href="/collections?category=special-offers" className="hover:text-[#f1d78a] transition-colors">Special Offers</Link></li>
              <li><Link href="/wishlist" className="hover:text-[#f1d78a] transition-colors">My Wishlist</Link></li>
              <li><Link href="/enquiry-bag" className="hover:text-[#f1d78a] transition-colors">Enquiry Bag</Link></li>
              <li><Link href="/store" className="hover:text-[#f1d78a] transition-colors">Store Location & Hours</Link></li>
            </ul>
          </div>

          <div className="space-y-3.5">
            <h3 className="font-display text-xs uppercase tracking-[0.22em] text-[#f1d78a] mb-4">
              Showroom & Contact
            </h3>
            <div className="flex items-start gap-2.5 text-sm text-[#b7b0a2]">
              <MapPin className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
              <div>
                <p className="text-[#f2eadb] font-medium">{settings.store_name}</p>
                <p className="text-xs leading-relaxed text-[#a5a095]">
                  {settings.address_line1}
                  {settings.address_line2 ? (
                    <>
                      <br />
                      {settings.address_line2}
                    </>
                  ) : null}
                  <br />
                  {settings.city}, {settings.state} 523280, {settings.country}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-[#a5a095]">
              <Clock className="h-4 w-4 text-[#d4af37] shrink-0 mt-0.5" />
              <span>{settings.opening_hours}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#a5a095]">
              <Phone className="h-4 w-4 text-[#d4af37] shrink-0" />
              {hasPhone ? (
                <a
                  href={`tel:+${phoneDigits.length === 10 ? "91" : ""}${phoneDigits}`}
                  onClick={() =>
                    logEnquiry({
                      product_name: "Footer Call Now",
                      enquiry_type: "phone_call",
                    })
                  }
                  className="text-[#f1d78a] hover:underline"
                >
                  {settings.phone_display}
                </a>
              ) : (
                <span>{settings.phone_display}</span>
              )}
            </div>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerWhatsApp({
                    title: `Enquire on WhatsApp`,
                    message: buildGeneralStoreMessage(settings, "general"),
                    enquiry: {
                      product_name: "Footer WhatsApp Enquiry",
                      enquiry_type: "whatsapp_product",
                    },
                  })
                }
                className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.14em] cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </button>
              <a
                href={settings.maps_directions_url || "https://www.google.com/maps/search/?api=1&query=Ongole,+Andhra+Pradesh"}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-gold inline-flex items-center gap-1 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.14em]"
              >
                Directions <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="gold-divider my-8" />

        {/* Customer Service & Legal Information */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 mb-8">
          <div>
            <h3 className="font-display text-xs uppercase tracking-[0.22em] text-[#f1d78a] mb-3.5">
              Customer Service
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-[#b7b0a2]">
              <li><Link href="/store" className="hover:text-[#f1d78a] transition-colors">Contact Us</Link></li>
              <li><Link href="/store" className="hover:text-[#f1d78a] transition-colors">Visit Store</Link></li>
              <li><Link href="/return-exchange-policy" className="hover:text-[#f1d78a] transition-colors">Return and Exchange Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#f1d78a] transition-colors">Refund Policy</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-[#f1d78a] transition-colors">Shipping Policy</Link></li>
              <li><Link href="/cancellation-policy" className="hover:text-[#f1d78a] transition-colors">Cancellation Policy</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs uppercase tracking-[0.22em] text-[#f1d78a] mb-3.5">
              Legal Information
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-[#b7b0a2]">
              <li><Link href="/terms-and-conditions" className="hover:text-[#f1d78a] transition-colors">Terms and Conditions</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-[#f1d78a] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-[#f1d78a] transition-colors">Cookie Policy</Link></li>
              <li><Link href="/grievance-policy" className="hover:text-[#f1d78a] transition-colors">Grievance Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="gold-divider my-6" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8f897d] lg:pr-44">
          <p>
            © {new Date().getFullYear()} {settings.store_name}, {settings.city}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span>Catalog &amp; In-Store Showroom Only</span>
            <Link
              href="/login"
              className="text-[#a8a090] hover:text-[#f1d78a] transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
