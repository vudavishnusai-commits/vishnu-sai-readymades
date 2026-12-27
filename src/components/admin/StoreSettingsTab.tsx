"use client";

import { useState } from "react";
import { AlertTriangle, Save } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { isGoogleMapsEmbedUrl, isPlaceholderValue } from "@/lib/utils";

const SETTINGS_FIELDS: Array<{ key: keyof StoreSettings; label: string; critical?: boolean }> = [
  { key: "store_name", label: "Store Name", critical: true },
  { key: "tagline", label: "Brand Tagline" },
  { key: "hero_heading", label: "Hero Heading" },
  { key: "hero_tagline", label: "Hero Tagline" },
  { key: "address_line1", label: "Street Address Line 1", critical: true },
  { key: "address_line2", label: "Complex / Area Line 2", critical: true },
  { key: "landmark", label: "Landmark", critical: true },
  { key: "opening_hours", label: "Opening & Closing Hours", critical: true },
  { key: "phone_display", label: "Contact Phone (Display)", critical: true },
  { key: "phone_raw", label: "Contact Phone Digits (e.g. 919XXXXXXXXX)", critical: true },
  { key: "whatsapp_raw", label: "WhatsApp Number Digits (e.g. 919XXXXXXXXX)", critical: true },
  { key: "email", label: "Store Email" },
  { key: "maps_directions_url", label: "Google Maps Directions URL" },
  { key: "maps_embed_url", label: "Google Maps Embed Iframe URL" },
];

export function StoreSettingsTab({
  settings,
  saving,
  onChange,
  onSubmit,
}: {
  settings: StoreSettings;
  saving: boolean;
  onChange: (next: StoreSettings) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const [dirty, setDirty] = useState(false);

  const missingCritical = SETTINGS_FIELDS.filter(
    (f) => f.critical && isPlaceholderValue(String(settings[f.key] ?? ""))
  );
  const nonEmbedMaps =
    Boolean(settings.maps_embed_url) &&
    !isPlaceholderValue(settings.maps_embed_url) &&
    !isGoogleMapsEmbedUrl(settings.maps_embed_url);

  const handleField = (key: keyof StoreSettings, value: string | boolean) => {
    setDirty(true);
    onChange({ ...settings, [key]: value });
  };

  return (
    <form
      onSubmit={(e) => {
        setDirty(false);
        onSubmit(e);
      }}
      className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d4af37]/20 pb-4">
        <div>
          <h2 className="font-display text-2xl text-gold-gradient">
            Store &amp; Contact Settings
          </h2>
          <p className="text-xs text-[#a5a095] mt-1">
            Changes save permanently and immediately update WhatsApp links, footer, hero &amp; store page.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {dirty && (
            <span className="rounded-full border border-amber-400/40 bg-amber-500/12 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200">
              Unsaved changes
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="btn-gold-shimmer inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {missingCritical.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <div>
            <p className="font-semibold">
              {missingCritical.length} showroom detail{missingCritical.length === 1 ? "" : "s"} still need real values:
            </p>
            <p className="mt-0.5 text-amber-200/90">
              {missingCritical.map((m) => m.label).join(" • ")}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SETTINGS_FIELDS.map((field) => {
          const val = String(settings[field.key] ?? "");
          const isPlaceholder = Boolean(field.critical && isPlaceholderValue(val));
          return (
            <div key={field.key}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-[11px] uppercase tracking-[0.16em] text-[#d4af37]">
                  {field.label}
                </label>
                {isPlaceholder && (
                  <span className="text-[10px] font-medium text-amber-300">Needs update</span>
                )}
              </div>
              <input
                type="text"
                value={val}
                onChange={(e) => handleField(field.key, e.target.value)}
                className={`w-full rounded-xl border bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none ${
                  isPlaceholder ? "border-amber-400/45" : "border-[#d4af37]/25"
                }`}
              />
              {field.key === "maps_embed_url" && nonEmbedMaps && (
                <p className="mt-1.5 text-[11px] text-sky-300 leading-relaxed">
                  Directions link detected — safely used for the &ldquo;Open Google Maps Directions&rdquo; button. To show an interactive iframe map, paste Google Maps&apos; <strong>Share → Embed a map</strong> URL (starts with <code>https://www.google.com/maps/embed?pb=...</code>).
                </p>
              )}
            </div>
          );
        })}

        <div className="md:col-span-2">
          <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
            About Story
          </label>
          <textarea
            rows={3}
            value={settings.about_story}
            onChange={(e) => handleField("about_story", e.target.value)}
            className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#e6d6aa] cursor-pointer md:col-span-2">
          <input
            type="checkbox"
            checked={settings.intro_enabled}
            onChange={(e) => handleField("intro_enabled", e.target.checked)}
            className="h-4 w-4 accent-[#d4af37]"
          />
          Show animated luxury brand intro overlay once per visitor session
        </label>
      </div>
    </form>
  );
}
