"use client";

import { useState } from "react";
import { Ruler, Sparkles, X, Check } from "lucide-react";

export function SizeAdvisorModal({
  open,
  onClose,
  availableSizes,
  categorySlug,
  onApplySize,
}: {
  open: boolean;
  onClose: () => void;
  availableSizes: string[];
  categorySlug: string;
  onApplySize: (size: string) => void;
}) {
  const [heightCm, setHeightCm] = useState(174);
  const [weightKg, setWeightKg] = useState(72);
  const [fit, setFit] = useState<"slim" | "regular" | "oversized">("regular");

  const isBottom = ["jeans", "trousers", "cargo-pants"].includes(categorySlug);

  // Rule-based sizing heuristic mapped strictly to available sizes
  const computeRecommendation = () => {
    let targetLabel = "L";
    if (isBottom) {
      let waist = Math.round(28 + (weightKg - 55) * 0.28 + (heightCm > 180 ? 1 : 0));
      if (fit === "slim") waist -= 1;
      if (fit === "oversized") waist += 2;
      waist = Math.max(28, Math.min(38, waist));
      const numericSizes = availableSizes.map((s) => Number(s)).filter((n) => !Number.isNaN(n));
      if (numericSizes.length > 0) {
        const nearest = numericSizes.reduce((a, b) =>
          Math.abs(b - waist) < Math.abs(a - waist) ? b : a
        );
        targetLabel = String(nearest);
      } else {
        targetLabel = availableSizes[0] || "32";
      }
    } else if (categorySlug === "jackets") {
      let chest = Math.round(36 + (weightKg - 55) * 0.28);
      if (fit === "oversized") chest += 2;
      const numericSizes = availableSizes.map((s) => Number(s)).filter((n) => !Number.isNaN(n));
      if (numericSizes.length > 0) {
        const nearest = numericSizes.reduce((a, b) =>
          Math.abs(b - chest) < Math.abs(a - chest) ? b : a
        );
        targetLabel = String(nearest);
      } else {
        targetLabel = availableSizes[0] || "40";
      }
    } else {
      const score = weightKg + (heightCm - 165) * 0.45 + (fit === "oversized" ? 8 : fit === "slim" ? -5 : 0);
      const raw = score < 64 ? "S" : score < 74 ? "M" : score < 84 ? "L" : score < 95 ? "XL" : "XXL";
      targetLabel = availableSizes.includes(raw) ? raw : availableSizes[1] || availableSizes[0] || raw;
    }

    const confidence = weightKg >= 50 && weightKg <= 105 ? "Medium–High (Estimate)" : "Moderate (Verify In-Store)";
    return { size: targetLabel, confidence };
  };

  const rec = computeRecommendation();

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-vsr-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel w-full max-w-md rounded-3xl border-[#d4af37]/40 p-6 space-y-5 animate-vsr-pop"
      >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f1d78a]">
                  <Ruler className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg text-[#faf7f0]">AI Size Advisor</h3>
                  <p className="text-[11px] text-[#a5a095]">Optional measurements stay on your device</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 cursor-pointer"
                aria-label="Close Size Advisor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#c7beab]">Height</span>
                  <span className="font-semibold text-[#f1d78a]">{heightCm} cm</span>
                </div>
                <input
                  type="range"
                  min={145}
                  max={200}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full accent-[#d4af37] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#c7beab]">Weight</span>
                  <span className="font-semibold text-[#f1d78a]">{weightKg} kg</span>
                </div>
                <input
                  type="range"
                  min={42}
                  max={120}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full accent-[#d4af37] cursor-pointer"
                />
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#d4af37] mb-2">
                  Preferred Fit
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["slim", "regular", "oversized"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFit(f)}
                      className={`rounded-xl border py-2 text-xs capitalize cursor-pointer ${
                        fit === f
                          ? "border-[#f1d78a] bg-gold-metallic text-[#09090b] font-semibold"
                          : "border-white/15 bg-[#121216] text-[#d4cbb8]"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#d4af37]/35 bg-[#12100b] p-4 text-center">
              <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">
                <Sparkles className="h-3 w-3" /> Suggested Size
              </p>
              <p className="mt-1 font-display text-4xl text-gold-gradient">{rec.size}</p>
              <p className="mt-1 text-[11px] text-[#b4ab98]">
                Confidence: <strong className="text-[#f1d78a]">{rec.confidence}</strong>
              </p>
              <p className="mt-2 text-[10px] leading-relaxed text-[#8f897d]">
                Estimate only — never guarantees an exact fit. Manual size selection and in-store trials at Ongole are always available.
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="btn-outline-gold flex-1 rounded-xl py-3 text-xs uppercase cursor-pointer"
              >
                Choose Manually
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplySize(rec.size);
                  onClose();
                }}
                className="btn-gold-shimmer flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-xs uppercase cursor-pointer"
              >
                <Check className="h-4 w-4" /> Select {rec.size}
              </button>
            </div>
      </div>
    </div>
  );
}
