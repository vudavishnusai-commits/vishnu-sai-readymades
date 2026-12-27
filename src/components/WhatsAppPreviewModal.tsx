"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, Settings, X } from "lucide-react";
import { useStore } from "./StoreProvider";

export function WhatsAppPreviewModal() {
  const { waModal, closeWaModal, pushToast } = useStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waModal.message);
      setCopied(true);
      pushToast("Enquiry message copied to clipboard", "emerald");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast("Please select and copy the message manually", "gold");
    }
  };

  if (!waModal.open) return null;

  return (
    <div
      onClick={closeWaModal}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-vsr-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel w-full max-w-lg rounded-2xl border-[#d4af37]/40 p-5 sm:p-6 animate-vsr-pop"
      >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base sm:text-lg tracking-[0.06em] text-[#f8f5ee]">
                    {waModal.title}
                  </h3>
                  <p className="text-xs text-[#a5a095]">
                    {waModal.hasRealNumber
                      ? "Ready to open in WhatsApp"
                      : "Message generated — add store WhatsApp number in Admin"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeWaModal}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#c8bea8] hover:border-[#d4af37] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#d4af37]/20 bg-[#0b0b0e] p-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#d4af37]">
                Auto-Generated WhatsApp Message
              </p>
              <pre className="whitespace-pre-wrap break-words font-sans text-xs sm:text-sm leading-relaxed text-[#ece4d2] max-h-60 overflow-y-auto">
                {waModal.message}
              </pre>
            </div>

            {!waModal.hasRealNumber && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-200/90">
                <Settings className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                <span>
                  Our direct WhatsApp number is being updated — you can still copy or share this generated enquiry message directly.
                </span>
              </div>
            )}

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="btn-outline-gold flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy Message"}
              </button>
              {waModal.hasRealNumber && waModal.url ? (
                <a
                  href={waModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeWaModal}
                  className="btn-gold-shimmer flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs uppercase tracking-[0.14em]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Open WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(waModal.message)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeWaModal}
                  className="btn-gold-shimmer flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs uppercase tracking-[0.14em]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share via WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
      </div>
    </div>
  );
}
