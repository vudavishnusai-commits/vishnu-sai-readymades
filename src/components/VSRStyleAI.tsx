"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  MessageCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Wand2,
  X,
  ArrowRight,
  Globe2,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { buildProductEnquiryMessage, formatINR } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  products?: Product[];
  alternatives?: Product[];
  provider?: string;
}

const QUICK_PROMPTS_EN = [
  "Black shirts under ₹3000",
  "Wedding outfit for men",
  "Matching jeans for white shirt",
  "Trending hoodies & cargos",
];

const QUICK_PROMPTS_TE = [
  "నాకు బ్లాక్ షర్ట్ చూపించు",
  "పెళ్లి కోసం కుర్తా సెట్",
  "బ్లూ జీన్స్",
  "కాలేజీ ఔట్‌ఫిట్",
];

export function VSRStyleAI() {
  const pathname = usePathname();
  const { aiOpen, setAiOpen, settings, triggerWhatsApp, pushToast, perfProfile } = useStore();
  const [lang, setLang] = useState<"en" | "te">("en");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Welcome to VSR Style AI — your 24/7 personal stylist for Vishnu Sai Readymades, Ongole. Ask in English or Telugu for outfit ideas, budgets, colours, or stock availability.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register")
  )
    return null;

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const device =
        typeof window !== "undefined" && window.innerWidth < 768
          ? "mobile"
          : typeof window !== "undefined" && window.innerWidth < 1024
          ? "tablet"
          : "desktop";
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, language: lang, device }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            text: data.error || "Please try browsing our collections directly.",
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply,
          products: data.products || [],
          alternatives: data.alternatives || [],
          provider: data.provider,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: "I couldn't connect right now. You can continue browsing all collections normally.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      pushToast("Voice input isn't supported in this browser. Please type your query.", "gold");
      return;
    }

    try {
      const recognition = new Rec();
      recognition.lang = lang === "te" ? "te-IN" : "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setInput(transcript);
          sendMessage(transcript);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        pushToast("Microphone access denied or no speech detected.", "rose");
      };
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      pushToast("Could not start voice shopping.", "rose");
    }
  };

  const quickPrompts = lang === "te" ? QUICK_PROMPTS_TE : QUICK_PROMPTS_EN;

  return (
    <>
      {/* Animated Floating AI Orb */}
      {!aiOpen && (
        <button
          type="button"
          onClick={() => {
            setAiOpen(true);
            fetch("/api/analytics/track", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ event_type: "ai_open", device_type: typeof window !== "undefined" && window.innerWidth < 768 ? "mobile" : "desktop" }),
            }).catch(() => {});
          }}
          className="fixed bottom-[calc(8.4rem+env(safe-area-inset-bottom))] right-3 sm:right-5 lg:bottom-[5.25rem] lg:right-6 z-40 group flex items-center gap-2 rounded-full border border-[#f1d78a]/60 bg-gradient-to-br from-[#1d180e] via-[#0e0c09] to-[#231b0b] p-2 lg:p-2 lg:pr-3.5 text-[#f6e8be] shadow-[0_12px_28px_rgba(0,0,0,0.75),0_0_20px_-6px_rgba(212,175,55,0.5)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          aria-label="VSR Style AI Assistant"
        >
          <span
            className={`relative flex h-8 w-8 items-center justify-center rounded-full bg-gold-metallic text-[#09090b] shadow-inner ${
              perfProfile.reducedMotion || perfProfile.quality === "mobile"
                ? ""
                : "animate-pulse-gold"
            }`}
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="hidden lg:flex flex-col text-left leading-none">
            <span className="font-display text-[10px] font-semibold tracking-[0.14em] text-[#f3dc94]">
              Style AI
            </span>
            <span className="mt-0.5 text-[9px] text-[#b9ae98]">
              EN • తెలుగు
            </span>
          </span>
        </button>
      )}

      {/* Glassmorphic Chat Panel */}
      {aiOpen && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-5 lg:bottom-6 lg:right-6 z-[65] flex h-[68vh] max-h-[580px] sm:w-[400px] flex-col overflow-hidden rounded-3xl border border-[#d4af37]/45 bg-[#0a0a0d]/96 backdrop-blur-xl shadow-[0_28px_80px_rgba(0,0,0,0.88),0_0_36px_-12px_rgba(212,175,55,0.35)] animate-vsr-pop">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#d4af37]/22 bg-gradient-to-r from-[#17130b] via-[#0e0e12] to-[#17130b] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-metallic text-[#09090b]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm tracking-[0.1em] text-[#f3dc94]">
                    VSR Style AI
                  </h2>
                  <p className="text-[10px] text-[#a5a095]">
                    24/7 Catalogue Stylist • EN &amp; తెలుగు
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMessages([
                      {
                        id: "welcome",
                        role: "assistant",
                        text: "Conversation cleared! Ask in English or Telugu for outfits, budgets, colours, or stock availability.",
                      },
                    ])
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#c8bea8] hover:border-[#d4af37] hover:text-[#f1d78a] cursor-pointer"
                  aria-label="Clear conversation history"
                  title="Clear chat history"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLang((l) => (l === "en" ? "te" : "en"))}
                  className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/35 bg-[#121216] px-2.5 py-1 text-[10px] font-semibold text-[#f1d78a] hover:bg-[#d4af37]/15 cursor-pointer"
                  title="Switch English / Telugu"
                >
                  <Globe2 className="h-3 w-3" />
                  {lang === "en" ? "తెలుగు" : "EN"}
                </button>
                <button
                  type="button"
                  onClick={() => setAiOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#c8bea8] hover:border-[#d4af37] cursor-pointer"
                  aria-label="Close AI Assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Quick link to AI Studio */}
            <div className="flex items-center justify-between border-b border-white/8 bg-[#0e0e12] px-4 py-1.5 text-[10px]">
              <span className="text-[#a5a095]">Need full styling tools?</span>
              <Link
                href="/ai-studio"
                onClick={() => setAiOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-[#f1d78a] hover:underline"
              >
                <Wand2 className="h-3 w-3" /> Open AI Studio
              </Link>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gold-metallic text-[#09090b] font-medium"
                        : "border border-[#d4af37]/20 bg-[#141418] text-[#eee6d6]"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Real Database Product Cards */}
                  {((msg.products && msg.products.length > 0) ||
                    (msg.alternatives && msg.alternatives.length > 0)) && (
                    <div className="mt-2 grid w-full grid-cols-1 gap-2">
                      {(msg.products && msg.products.length > 0
                        ? msg.products
                        : msg.alternatives || []
                      ).map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-2.5 rounded-xl border border-[#d4af37]/22 bg-[#111115] p-2 hover:border-[#d4af37]/55 transition-colors"
                        >
                          <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg">
                            <Image
                              src={p.images[0] || "/images/mens-shirts.jpg"}
                              alt={p.name}
                              fill
                              sizes="48px"
                              quality={60}
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/products/${p.slug}`}
                              onClick={() => setAiOpen(false)}
                              className="line-clamp-1 text-xs font-medium text-[#faf7f0] hover:text-[#f1d78a]"
                            >
                              {p.name}
                            </Link>
                            <p className="text-xs font-semibold text-[#d4af37] mt-0.5">
                              {formatINR(p.price)}{" "}
                              <span className="text-[10px] font-normal text-[#9e988c]">
                                • {p.stock_status === "in_stock" ? "In Stock" : "Limited"}
                              </span>
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <Link
                                href={`/products/${p.slug}`}
                                onClick={() => setAiOpen(false)}
                                className="inline-flex items-center gap-0.5 text-[10px] text-[#e8d5a1] hover:underline"
                              >
                                View <ArrowRight className="h-2.5 w-2.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  triggerWhatsApp({
                                    title: `Enquire: ${p.name}`,
                                    message: buildProductEnquiryMessage({
                                      storeName: settings.store_name,
                                      productName: p.name,
                                      price: p.price,
                                      size: p.sizes[0] || "M",
                                      color: p.colors[0]?.name || "Classic Black",
                                      quantity: 1,
                                    }),
                                    enquiry: {
                                      product_id: p.id,
                                      product_name: p.name,
                                      enquiry_type: "whatsapp_product",
                                      selected_size: p.sizes[0] || "M",
                                      selected_color: p.colors[0]?.name || "Classic Black",
                                      quantity: 1,
                                      estimated_total: p.price,
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                              >
                                <MessageCircle className="h-2.5 w-2.5" /> WhatsApp
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 rounded-2xl border border-[#d4af37]/20 bg-[#141418] px-3.5 py-2.5 text-xs text-[#d4af37] w-fit">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  Checking live showroom catalogue...
                </div>
              )}
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-t border-white/8 px-3 py-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="shrink-0 rounded-full border border-[#d4af37]/28 bg-[#141418] px-3 py-1 text-[10px] text-[#e6d6aa] hover:border-[#d4af37] cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Input Bar + Voice Mic */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-[#d4af37]/22 bg-[#0c0c10] p-3"
            >
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={listening ? "Stop voice recording" : "Voice search"}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer ${
                  listening
                    ? "border-rose-400 bg-rose-500/25 text-rose-300 animate-pulse"
                    : "border-[#d4af37]/35 bg-[#15151a] text-[#f1d78a] hover:border-[#f1d78a]"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  listening
                    ? "Listening... speak now"
                    : lang === "te"
                    ? "తెలుగు లేదా English లో అడగండి..."
                    : "Ask for shirts, budgets, outfits..."
                }
                className="flex-1 rounded-full border border-[#d4af37]/25 bg-[#141418] px-3.5 py-2.5 text-xs text-[#f8f5ee] placeholder:text-[#847e73] focus:border-[#f1d78a] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-metallic text-[#09090b] disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
          </form>
        </div>
      )}
    </>
  );
}
