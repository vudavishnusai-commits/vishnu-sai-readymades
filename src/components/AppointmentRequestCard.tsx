"use client";

import { useState } from "react";
import { Calendar, MessageCircle, Ruler } from "lucide-react";
import { useStore } from "./StoreProvider";

export function AppointmentRequestCard() {
  const { settings, triggerWhatsApp } = useStore();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("Evening (5:00 PM – 8:30 PM)");
  const [purpose, setPurpose] = useState<"showroom" | "fitting">("showroom");
  const [note, setNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      `Hello ${settings.store_name},`,
      "",
      purpose === "fitting"
        ? "I would like to request a personal fitting appointment at your Ongole showroom:"
        : "I would like to schedule a showroom visit:",
      "",
      name.trim() ? `Name: ${name.trim()}` : null,
      date ? `Preferred Date: ${date}` : null,
      `Preferred Time: ${slot}`,
      note.trim() ? `Styles / Notes: ${note.trim()}` : null,
      "",
      "Please confirm availability. Thank you!",
    ].filter((l) => l !== null);

    triggerWhatsApp({
      title: purpose === "fitting" ? "Fitting Appointment Request" : "Showroom Visit Request",
      message: lines.join("\n"),
      enquiry: {
        product_name:
          purpose === "fitting" ? "Personal Fitting Appointment" : "Showroom Visit Appointment",
        enquiry_type: "store_visit",
        customer_note: [date, slot, note.trim()].filter(Boolean).join(" • ") || null,
      },
    });
  };

  return (
    <div className="glass-panel mt-10 rounded-3xl border-[#d4af37]/30 p-6 sm:p-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#d4af37]">
            <Calendar className="h-3.5 w-3.5" /> Personal Showroom Care
          </p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl text-[#faf7f0]">
            Request a Showroom or Fitting Visit
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#a8a194]">
            No payment required — sends a quick pre-formatted WhatsApp request to our Ongole team.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-[#d4af37]/28 bg-[#0d0d11] p-1 w-fit">
          <button
            type="button"
            onClick={() => setPurpose("showroom")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              purpose === "showroom"
                ? "bg-gold-metallic text-[#09090b] font-semibold"
                : "text-[#cfc7b6]"
            }`}
          >
            Showroom Visit
          </button>
          <button
            type="button"
            onClick={() => setPurpose("fitting")}
            className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              purpose === "fitting"
                ? "bg-gold-metallic text-[#09090b] font-semibold"
                : "text-[#cfc7b6]"
            }`}
          >
            <Ruler className="h-3.5 w-3.5" /> Fitting
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name (optional)"
          className="rounded-xl border border-[#d4af37]/25 bg-[#0e0e12] px-4 py-3 text-sm text-[#f8f5ee] placeholder:text-[#7c766c] focus:border-[#d4af37] focus:outline-none"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Preferred visit date"
          className="rounded-xl border border-[#d4af37]/25 bg-[#0e0e12] px-4 py-3 text-sm text-[#f8f5ee] focus:border-[#d4af37] focus:outline-none"
        />
        <select
          value={slot}
          onChange={(e) => setSlot(e.target.value)}
          aria-label="Preferred time slot"
          className="rounded-xl border border-[#d4af37]/25 bg-[#0e0e12] px-4 py-3 text-sm text-[#f8f5ee] focus:border-[#d4af37] focus:outline-none"
        >
          <option>Morning (10:30 AM – 1:00 PM)</option>
          <option>Afternoon (1:00 PM – 5:00 PM)</option>
          <option>Evening (5:00 PM – 8:30 PM)</option>
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What are you looking for? (e.g., Wedding kurta set, black shirts, size L)"
          className="sm:col-span-2 rounded-xl border border-[#d4af37]/25 bg-[#0e0e12] px-4 py-3 text-sm text-[#f8f5ee] placeholder:text-[#7c766c] focus:border-[#d4af37] focus:outline-none"
        />
        <button
          type="submit"
          className="btn-gold-shimmer flex items-center justify-center gap-2 rounded-xl py-3 px-5 text-xs uppercase tracking-[0.14em] cursor-pointer"
        >
          <MessageCircle className="h-4 w-4" /> Send on WhatsApp
        </button>
      </form>
    </div>
  );
}
