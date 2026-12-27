"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "./StoreProvider";
import { buildBagEnquiryMessage, formatINR } from "@/lib/utils";

export function EnquiryBagDrawer() {
  const {
    bag,
    bagCount,
    bagTotal,
    bagDrawerOpen,
    setBagDrawerOpen,
    updateBagQty,
    removeFromBag,
    clearBag,
    settings,
    triggerWhatsApp,
  } = useStore();
  const [note, setNote] = useState("");

  const handleSendWhatsApp = () => {
    if (bag.length === 0) return;
    const message = buildBagEnquiryMessage({
      storeName: settings.store_name,
      items: bag,
      customerNote: note,
    });
    triggerWhatsApp({
      title: `Send Enquiry Bag (${bagCount} ${bagCount === 1 ? "item" : "items"})`,
      message,
      enquiry: {
        product_name: `Enquiry Bag (${bag.length} styles)`,
        enquiry_type: "whatsapp_bag",
        quantity: bagCount,
        estimated_total: bagTotal,
        customer_note: note || null,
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
    setBagDrawerOpen(false);
  };

  if (!bagDrawerOpen) return null;

  return (
    <div
      onClick={() => setBagDrawerOpen(false)}
      className="fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex justify-end animate-vsr-fade"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[#d4af37]/30 bg-[#0a0a0d] shadow-2xl animate-vsr-drawer"
      >
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#d4af37]" />
                <div>
                  <h2 className="font-display text-base tracking-[0.12em] text-[#f8f5ee] uppercase">
                    Enquiry Bag
                  </h2>
                  <p className="text-[11px] text-[#a5a095]">
                    {bagCount} {bagCount === 1 ? "piece" : "pieces"} • WhatsApp enquiry list, not a checkout
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBagDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#cfc7b6] hover:border-[#d4af37] cursor-pointer"
                aria-label="Close Enquiry Bag"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {bag.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/25 bg-[#141418] text-[#d4af37]/70">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="font-display text-lg text-[#f1e9d8]">Your bag is empty</p>
                  <p className="mt-1.5 max-w-xs text-xs text-[#9e988c] leading-relaxed">
                    Add your favourite shirts, denim, or festive kurtas to send one instant availability enquiry on WhatsApp.
                  </p>
                  <Link
                    href="/collections"
                    onClick={() => setBagDrawerOpen(false)}
                    className="btn-gold-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs uppercase tracking-[0.15em]"
                  >
                    Explore Collections <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <>
                  {bag.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-3 rounded-xl border border-[#d4af37]/18 bg-[#121216] p-3"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setBagDrawerOpen(false)}
                        className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10"
                      >
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          quality={65}
                          className="object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={() => setBagDrawerOpen(false)}
                              className="line-clamp-1 text-sm font-medium text-[#f8f5ee] hover:text-[#f1d78a]"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromBag(item.key)}
                              className="text-[#8f897d] hover:text-rose-400 cursor-pointer shrink-0"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#b4ad9f]">
                            <span className="rounded border border-white/12 px-1.5 py-0.5">
                              Size: {item.size}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded border border-white/12 px-1.5 py-0.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-white/25"
                                style={{ backgroundColor: item.colorHex }}
                              />
                              {item.color}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[#d4af37]/30 bg-[#0b0b0e]">
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.key, item.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center text-[#d4af37] hover:bg-[#d4af37]/10 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-semibold text-[#f8f5ee]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.key, item.quantity + 1)}
                              className="flex h-7 w-7 items-center justify-center text-[#d4af37] hover:bg-[#d4af37]/10 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-semibold text-[#f1d78a]">
                            {formatINR(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="pt-2">
                    <label
                      htmlFor="drawer-enquiry-note"
                      className="block text-[11px] uppercase tracking-[0.16em] text-[#a5a095] mb-1.5"
                    >
                      Optional Store Visit Note
                    </label>
                    <input
                      id="drawer-enquiry-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g., Planning to visit Saturday evening for fitting"
                      className="w-full rounded-xl border border-[#d4af37]/25 bg-[#121216] px-3.5 py-2.5 text-xs text-[#f8f5ee] placeholder:text-[#7c766c] focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            {bag.length > 0 && (
              <div className="border-t border-[#d4af37]/20 bg-[#0d0d11] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.16em] text-[#a5a095]">
                    Estimated In-Store Total
                  </span>
                  <span className="font-display text-xl font-semibold text-gold-gradient">
                    {formatINR(bagTotal)}
                  </span>
                </div>
                <p className="text-[11px] text-[#8f897d]">
                  Catalog enquiry only — no online payment or shipping. Reserve availability on WhatsApp for your store visit.
                </p>
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  Send List via WhatsApp
                </button>
                <div className="flex items-center justify-between pt-1">
                  <Link
                    href="/enquiry-bag"
                    onClick={() => setBagDrawerOpen(false)}
                    className="text-xs text-[#f1d78a] underline underline-offset-4 hover:text-white"
                  >
                    Manage Full Bag
                  </Link>
                  <button
                    type="button"
                    onClick={clearBag}
                    className="text-xs text-[#9e988c] hover:text-rose-400 cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            )}
      </aside>
    </div>
  );
}
