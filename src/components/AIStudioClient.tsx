"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Eye,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";
import { buildBagEnquiryMessage, formatINR } from "@/lib/utils";

type StudioTab = "outfit" | "visual" | "tryon";

const OCCASIONS = [
  "College Look",
  "Birthday Party Look",
  "Wedding Look",
  "Festival Look",
  "Casual Streetwear",
  "Formal Office Look",
];

function classifyRgbColor(r: number, g: number, b: number): string {
  const brightness = (r + g + b) / 3;
  if (brightness < 65) return "Black";
  if (brightness > 210 && Math.max(r, g, b) - Math.min(r, g, b) < 28) return "White";
  if (b > r + 25 && b > g + 15) return "Blue";
  if (g > r + 18 && g > b + 12) return "Green";
  if (r > 165 && g > 135 && b < 110) return "Gold";
  if (Math.max(r, g, b) - Math.min(r, g, b) < 24) return "Charcoal";
  return r > b ? "Champagne" : "Navy";
}

export function AIStudioClient({ allProducts }: { allProducts: Product[] }) {
  const params = useSearchParams();
  const initialTab = (params.get("tab") as StudioTab) || "outfit";
  const [tab, setTab] = useState<StudioTab>(
    ["outfit", "visual", "tryon"].includes(initialTab) ? initialTab : "outfit"
  );
  const { addToBag, settings, triggerWhatsApp, pushToast } = useStore();

  // --- OUTFIT GENERATOR STATE ---
  const [occasion, setOccasion] = useState("Wedding Look");
  const [budget, setBudget] = useState(9000);
  const [color, setColor] = useState("Any");
  const [style, setStyle] = useState("Tailored");
  const [size, setSize] = useState("M");
  const [outfitResult, setOutfitResult] = useState<{
    items: Product[];
    totalPrice: number;
    withinBudget: boolean;
    summary: string;
    tip: string;
  } | null>(null);
  const [generating, setGenerating] = useState(false);

  const runOutfitGenerator = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion, budget, color, style, size }),
      });
      if (res.ok) setOutfitResult(await res.json());
    } finally {
      setGenerating(false);
    }
  };

  const addOutfitToBag = () => {
    if (!outfitResult) return;
    outfitResult.items.forEach((p, idx) => {
      const sz = p.sizes.includes(size) ? size : p.sizes[0] || "M";
      const col = p.colors[0] || { name: "Obsidian Black", hex: "#111113" };
      addToBag({
        product: p,
        size: sz,
        color: col.name,
        colorHex: col.hex,
        quantity: 1,
        openDrawer: idx === outfitResult.items.length - 1,
      });
    });
  };

  // --- VISUAL SEARCH STATE ---
  const [visualPreview, setVisualPreview] = useState<string | null>(null);
  const [visualBusy, setVisualBusy] = useState(false);
  const [visualResult, setVisualResult] = useState<{
    detected: { category: string; color: string; pattern: string; style: string };
    privacyNote: string;
    provider: string;
    matches: Product[];
  } | null>(null);

  const handleVisualFile = async (file: File | null) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setVisualPreview(objectUrl);
    setVisualBusy(true);

    // Extract dominant colour purely on-device in canvas
    let dominantColor = "Black";
    try {
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(bmp, 0, 0, 24, 24);
        const data = ctx.getImageData(4, 4, 16, 16).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        dominantColor = classifyRgbColor(r / count, g / count, b / count);
      }
      bmp.close?.();
    } catch {
      dominantColor = "Black";
    }

    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("dominantColor", dominantColor);
      const res = await fetch("/api/ai/visual-search", { method: "POST", body: fd });
      if (res.ok) {
        setVisualResult(await res.json());
      } else {
        pushToast("Visual search unavailable right now", "rose");
      }
    } finally {
      setVisualBusy(false);
    }
  };

  // --- VIRTUAL TRY-ON (OPTIONAL LOCAL PREVIEW) ---
  const [tryOnConsent, setTryOnConsent] = useState(false);
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [selectedTryOnProduct, setSelectedTryOnProduct] = useState<Product | null>(
    allProducts[0] || null
  );
  const [overlayOpacity, setOverlayOpacity] = useState(0.58);
  const [overlayScale, setOverlayScale] = useState(0.62);
  const tryOnInputRef = useRef<HTMLInputElement>(null);

  const handleTryOnUpload = (file: File | null) => {
    if (!file || !tryOnConsent) return;
    if (userPhotoUrl) URL.revokeObjectURL(userPhotoUrl);
    setUserPhotoUrl(URL.createObjectURL(file));
  };

  const clearTryOnPhoto = () => {
    if (userPhotoUrl) URL.revokeObjectURL(userPhotoUrl);
    setUserPhotoUrl(null);
    pushToast("Your local preview photo was cleared from memory", "gold");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
      {/* Header */}
      <div className="mb-8 border-b border-[#d4af37]/20 pb-6">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
          <Sparkles className="h-3.5 w-3.5" /> Vishnu Sai Readymades • Style Assistant
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl text-gold-gradient">
          VSR AI Fashion Studio
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#a8a194]">
          Build complete outfits from live showroom stock, discover styles from any photo privately, or try an optional approximate garment preview — with zero customer photo storage.
        </p>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: "outfit" as const, label: "Outfit Generator", icon: Wand2 },
            { id: "visual" as const, label: "Visual Product Search", icon: Camera },
            { id: "tryon" as const, label: "Virtual Try-On (Optional)", icon: Eye },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                  active
                    ? "bg-gold-metallic text-[#09090b] shadow-[0_0_24px_-6px_rgba(212,175,55,0.6)]"
                    : "border border-[#d4af37]/30 bg-[#121216] text-[#d4cbb8] hover:border-[#d4af37]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* --- TAB 1: AI OUTFIT GENERATOR --- */}
      {tab === "outfit" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 glass-panel rounded-3xl p-6 space-y-5 h-fit">
            <h2 className="font-display text-xl text-[#faf7f0]">Style Preferences</h2>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.18em] text-[#d4af37] mb-2">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-white focus:border-[#f1d78a] focus:outline-none"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="uppercase tracking-[0.16em] text-[#d4af37]">Total Budget</span>
                <span className="font-semibold text-[#f1d78a]">{formatINR(budget)}</span>
              </div>
              <input
                type="range"
                min={2500}
                max={20000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-[#d4af37] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1.5">
                  Colour
                </label>
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3 py-2 text-xs text-white"
                >
                  {["Any", "Black", "Champagne", "Navy", "Gold", "Emerald", "Charcoal"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1.5">
                  Size
                </label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3 py-2 text-xs text-white"
                >
                  {["S", "M", "L", "XL", "XXL", "30", "32", "34", "36"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-1.5">
                Preferred Fit / Style
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["Tailored", "Regular", "Relaxed"].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStyle(s)}
                    className={`rounded-lg border py-2 text-[11px] cursor-pointer ${
                      style === s
                        ? "border-[#f1d78a] bg-gold-metallic text-[#09090b] font-semibold"
                        : "border-white/12 bg-[#121216] text-[#c7beab]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={runOutfitGenerator}
              disabled={generating}
              className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs uppercase tracking-[0.16em] cursor-pointer"
            >
              <Wand2 className="h-4 w-4" />
              {generating ? "Curating Outfit..." : "Generate Complete Outfit"}
            </button>
          </div>

          <div className="lg:col-span-8">
            {!outfitResult ? (
              <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-12 text-center min-h-[360px]">
                <Wand2 className="h-10 w-10 text-[#d4af37]/80 mb-4" />
                <h3 className="font-display text-2xl text-[#f4ecda]">
                  Ready to style your {occasion}
                </h3>
                <p className="mt-2 max-w-md text-sm text-[#a5a095]">
                  Every outfit is assembled strictly from real in-stock garments at Vishnu Sai Readymades, Ongole.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#d4af37]/35">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">
                      {outfitResult.withinBudget ? "Within Your Budget" : "Closest In-Stock Match"}
                    </p>
                    <p className="mt-1 text-sm text-[#ece4d2]">{outfitResult.summary}</p>
                    <p className="mt-1.5 text-xs italic text-[#b9ae98]">
                      Stylist Tip: {outfitResult.tip}
                    </p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#9e988c]">
                      Estimated Total
                    </p>
                    <p className="font-display text-2xl text-gold-gradient">
                      {formatINR(outfitResult.totalPrice)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {outfitResult.items.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={addOutfitToBag}
                    className="btn-gold-shimmer flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 text-xs uppercase tracking-[0.16em] cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" /> Add Complete Outfit to Enquiry Bag
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerWhatsApp({
                        title: `Enquire Outfit: ${occasion}`,
                        message: buildBagEnquiryMessage({
                          storeName: settings.store_name,
                          items: outfitResult.items.map((p) => ({
                            key: `${p.id}::${size}`,
                            productId: p.id,
                            slug: p.slug,
                            name: p.name,
                            price: p.price,
                            original_price: p.original_price,
                            image: p.images[0] || "",
                            size: p.sizes.includes(size) ? size : p.sizes[0] || "M",
                            color: p.colors[0]?.name || "Obsidian",
                            colorHex: p.colors[0]?.hex || "#111113",
                            quantity: 1,
                            stock_status: p.stock_status,
                          })),
                          customerNote: `AI Stylist ${occasion} outfit`,
                        }),
                        enquiry: {
                          product_name: `AI Outfit (${occasion})`,
                          enquiry_type: "whatsapp_bag",
                          quantity: outfitResult.items.length,
                          estimated_total: outfitResult.totalPrice,
                        },
                      })
                    }
                    className="btn-outline-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" /> Enquire Outfit on WhatsApp
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- TAB 2: AI VISUAL PRODUCT SEARCH --- */}
      {tab === "visual" && (
        <div className="space-y-8">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1 space-y-3">
              <h2 className="font-display text-2xl text-[#faf7f0]">
                Upload a Clothing Photo
              </h2>
              <p className="text-sm text-[#b4ab98] leading-relaxed">
                Identify dominant colour, category, and style cues to find visually similar garments currently in our Ongole catalogue.
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Private by design — processed in memory and deleted immediately. Never saved to disk.
              </p>
              <div className="pt-2">
                <label className="btn-gold-shimmer inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.16em] cursor-pointer">
                  <Upload className="h-4 w-4" />
                  {visualBusy ? "Analyzing Image..." : "Choose Clothing Image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleVisualFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            {visualPreview && (
              <div className="relative h-56 w-44 overflow-hidden rounded-2xl border border-[#d4af37]/45 shrink-0">
                <img src={visualPreview} alt="Uploaded reference" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          {visualResult && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 px-3 py-1 text-[#f1d78a]">
                    Colour: {visualResult.detected.color}
                  </span>
                  <span className="rounded-full border border-white/15 px-3 py-1 text-[#e6d6aa]">
                    Category: {visualResult.detected.category}
                  </span>
                  <span className="rounded-full border border-white/15 px-3 py-1 text-[#e6d6aa]">
                    Pattern: {visualResult.detected.pattern}
                  </span>
                </div>
                <span className="text-[11px] text-[#9e988c]">{visualResult.privacyNote}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {visualResult.matches.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 3: OPTIONAL VIRTUAL TRY-ON PREVIEW --- */}
      {tab === "tryon" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-5 h-fit">
            <h2 className="font-display text-xl text-[#faf7f0]">
              Optional Virtual Try-On Preview
            </h2>
            <p className="text-xs sm:text-sm text-[#b4ab98] leading-relaxed">
              Preview an <strong className="text-[#f1d78a]">approximate overlay</strong> of our garments on your own photo strictly inside your browser. Zero upload or server storage.
            </p>
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-[11px] text-amber-200 leading-relaxed">
              <strong>Transparency Note:</strong> Photorealistic AI diffusion try-on requires an external paid try-on API key. This built-in studio provides an instant, private, approximate on-device overlay preview. Actual fit &amp; fabric drape should always be confirmed in-store.
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#e6d6aa] cursor-pointer">
              <input
                type="checkbox"
                checked={tryOnConsent}
                onChange={(e) => setTryOnConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#d4af37]"
              />
              I consent to previewing my selected photo locally in my browser memory (never uploaded or saved).
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!tryOnConsent}
                onClick={() => tryOnInputRef.current?.click()}
                className="btn-gold-shimmer inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer"
              >
                <Upload className="h-4 w-4" /> Select Photo
              </button>
              <input
                ref={tryOnInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleTryOnUpload(e.target.files?.[0] || null)}
              />
              {userPhotoUrl && (
                <button
                  type="button"
                  onClick={clearTryOnPhoto}
                  className="btn-outline-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-xs cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Photo
                </button>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#d4af37] mb-2">
                Select Garment to Preview
              </p>
              <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {allProducts.slice(0, 9).map((p) => {
                  const active = selectedTryOnProduct?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedTryOnProduct(p)}
                      className={`overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                        active ? "border-[#f1d78a] ring-1 ring-[#d4af37]" : "border-white/10 opacity-75"
                      }`}
                    >
                      <img src={p.images[0]} alt={p.name} className="h-20 w-full object-cover object-top" />
                      <p className="truncate p-1 text-[9px] text-[#f4ecda]">{p.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {userPhotoUrl && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="flex justify-between text-[11px] text-[#c7beab] mb-1">
                    <span>Overlay Blend</span>
                    <span>{Math.round(overlayOpacity * 100)}%</span>
                  </label>
                  <input
                    type="range"
                    min={0.2}
                    max={0.95}
                    step={0.05}
                    value={overlayOpacity}
                    onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                    className="w-full accent-[#d4af37]"
                  />
                </div>
                <div>
                  <label className="flex justify-between text-[11px] text-[#c7beab] mb-1">
                    <span>Garment Scale</span>
                    <span>{Math.round(overlayScale * 100)}%</span>
                  </label>
                  <input
                    type="range"
                    min={0.35}
                    max={0.95}
                    step={0.05}
                    value={overlayScale}
                    onChange={(e) => setOverlayScale(Number(e.target.value))}
                    className="w-full accent-[#d4af37]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 glass-panel rounded-3xl p-5 flex flex-col items-center justify-center min-h-[420px]">
            {!userPhotoUrl ? (
              <div className="text-center max-w-sm space-y-2">
                <Eye className="mx-auto h-10 w-10 text-[#d4af37]/75" />
                <p className="font-display text-xl text-[#f4ecda]">
                  Preview Stays 100% Private
                </p>
                <p className="text-xs text-[#a5a095]">
                  Tick the consent checkbox and select a photo to see an approximate overlay with any garment from our catalogue.
                </p>
              </div>
            ) : (
              <div className="w-full space-y-4">
                <div className="relative mx-auto aspect-[3/4] max-w-md overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-black">
                  <img
                    src={userPhotoUrl}
                    alt="Local preview"
                    className="h-full w-full object-cover"
                  />
                  {selectedTryOnProduct && (
                    <img
                      src={selectedTryOnProduct.images[0]}
                      alt={selectedTryOnProduct.name}
                      style={{
                        opacity: overlayOpacity,
                        transform: `translate(-50%, -44%) scale(${overlayScale})`,
                      }}
                      className="pointer-events-none absolute left-1/2 top-1/2 w-full rounded-xl object-contain mix-blend-screen"
                    />
                  )}
                  <span className="absolute bottom-3 left-3 right-3 rounded-full bg-black/80 px-3 py-1 text-center text-[10px] uppercase tracking-[0.14em] text-[#f1d78a]">
                    Approximate Local Preview — Verify Fit In-Store
                  </span>
                </div>

                {selectedTryOnProduct && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Link
                      href={`/products/${selectedTryOnProduct.slug}`}
                      className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs uppercase"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> View {selectedTryOnProduct.name}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
