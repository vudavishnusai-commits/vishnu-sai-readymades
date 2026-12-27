"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { buildBagEnquiryMessage, formatINR } from "@/lib/utils";

export default function EnquiryBagPage() {
  const {
    bag,
    bagCount,
    bagTotal,
    updateBagQty,
    removeFromBag,
    clearBag,
    settings,
    triggerWhatsApp,
    hydrated,
  } = useStore();
  const [customerNote, setCustomerNote] = useState("");

  const message = buildBagEnquiryMessage({
    storeName: settings.store_name,
    items: bag,
    customerNote,
  });

  const sendEnquiry = () => {
    triggerWhatsApp({
      title: `Send Enquiry Bag (${bagCount} ${bagCount === 1 ? "item" : "items"})`,
      message,
      enquiry: {
        product_name: `Enquiry Bag (${bag.length} styles)`,
        enquiry_type: "whatsapp_bag",
        quantity: bagCount,
        estimated_total: bagTotal,
        customer_note: customerNote || null,
        items: bag.map((i) => ({
          productId: i.productId,
          name: i.name,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          price: i.price,
        })),
      },
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
      <div className="mb-8 border-b border-[#d4af37]/20 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
            Enquiry List Only • Not an Online Checkout
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl text-gold-gradient">
            Enquiry Bag
          </h1>
          <p className="mt-2 text-sm text-[#a8a194]">
            This bag is a shortlist for WhatsApp enquiries and in-store trials — no payment is taken online. Review your styles, sizes, colours, and quantities, then send the list to {settings.store_name} on WhatsApp.
          </p>
        </div>
        {bag.length > 0 && (
          <button
            type="button"
            onClick={clearBag}
            className="text-xs uppercase tracking-[0.16em] text-[#9e988c] hover:text-rose-400 cursor-pointer w-fit"
          >
            Clear Entire Bag
          </button>
        )}
      </div>

      {!hydrated ? (
        <div className="h-64 rounded-3xl skeleton-gold" />
      ) : bag.length === 0 ? (
        <div className="glass-panel mx-auto max-w-lg rounded-3xl p-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#141418] text-[#d4af37]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl text-[#f4ecda]">
            Your Enquiry Bag is empty
          </h2>
          <p className="mt-2 text-sm text-[#a5a095]">
            Add multiple outfits to enquire about sizes, colours, and showroom availability in one effortless WhatsApp message.
          </p>
          <Link
            href="/collections"
            className="btn-gold-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs uppercase tracking-[0.16em]"
          >
            Browse Collections <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            {bag.map((item) => (
              <div
                key={item.key}
                className="glass-panel flex flex-col sm:flex-row gap-4 rounded-2xl p-4"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="relative h-36 sm:h-32 sm:w-28 shrink-0 overflow-hidden rounded-xl border border-white/10"
                >
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 112px"
                    quality={68}
                    className="object-cover object-top"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-display text-base sm:text-lg text-[#faf7f0] hover:text-[#f1d78a]"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-[#c7beab]">
                        <span className="rounded-md border border-[#d4af37]/25 bg-[#121216] px-2.5 py-0.5">
                          Size: <strong className="text-[#f1d78a]">{item.size}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d4af37]/25 bg-[#121216] px-2.5 py-0.5">
                          <span
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          {item.color}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromBag(item.key)}
                      className="text-[#9e988c] hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div className="inline-flex items-center rounded-xl border border-[#d4af37]/30 bg-[#0c0c0f]">
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.key, item.quantity - 1)}
                        className="flex h-9 w-9 items-center justify-center text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[34px] text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.key, item.quantity + 1)}
                        className="flex h-9 w-9 items-center justify-center text-[#f1d78a] hover:bg-[#d4af37]/10 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#9e988c]">
                        {formatINR(item.price)} each
                      </p>
                      <p className="font-display text-lg font-semibold text-[#f1d78a]">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <div className="glass-panel sticky top-24 rounded-3xl p-6 space-y-5">
              <h2 className="font-display text-xl text-[#faf7f0]">
                Enquiry Summary
              </h2>

              <div className="space-y-2.5 text-sm border-y border-white/10 py-4">
                <div className="flex justify-between text-[#c7beab]">
                  <span>Total Styles</span>
                  <span>{bag.length}</span>
                </div>
                <div className="flex justify-between text-[#c7beab]">
                  <span>Total Pieces</span>
                  <span>{bagCount}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/10 items-baseline">
                  <span className="text-xs uppercase tracking-[0.16em] text-[#a8a194]">
                    Estimated Store Value
                  </span>
                  <span className="font-display text-2xl font-semibold text-gold-gradient">
                    {formatINR(bagTotal)}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="bag-visit-note"
                  className="block text-[11px] uppercase tracking-[0.18em] text-[#d4af37] mb-2"
                >
                  Optional Note / Preferred Visit Time
                </label>
                <textarea
                  id="bag-visit-note"
                  rows={2}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="e.g., Visiting tomorrow around 6 PM, please keep these ready."
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-xs sm:text-sm text-[#f8f5ee] placeholder:text-[#7c766c] focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-[#d4af37]/20 bg-[#0b0b0e] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d4af37] mb-1.5">
                  Auto-Generated WhatsApp List
                </p>
                <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[#beb6a6]">
                  {message}
                </pre>
              </div>

              <button
                type="button"
                onClick={sendEnquiry}
                className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-4 text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                Send Complete List on WhatsApp
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#9e988c]">
                <Store className="h-3.5 w-3.5 text-[#d4af37]" />
                No online payment, shipping or checkout
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
