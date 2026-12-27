"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Loader2,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  DEFAULT_POLICY_SETTINGS,
  interpolatePolicyContent,
  type PolicyRecord,
  type PolicySettings,
  type PolicySlug,
  type PolicyStatus,
} from "@/lib/policies";
import type { StoreSettings } from "@/lib/types";
import { SafePolicyRenderer } from "../SafePolicyRenderer";

export function PolicyManagementTab({
  onToast,
  fallbackStoreSettings,
}: {
  onToast: (text: string, tone?: "gold" | "emerald" | "rose") => void;
  fallbackStoreSettings: StoreSettings | null;
}) {
  const [loading, setLoading] = useState(true);
  const [tableReady, setTableReady] = useState(false);
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [policySettings, setPolicySettings] = useState<PolicySettings>(DEFAULT_POLICY_SETTINGS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(fallbackStoreSettings);

  const [selectedSlug, setSelectedSlug] = useState<PolicySlug>("terms-and-conditions");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftShortDesc, setDraftShortDesc] = useState("");
  const [draftVersion, setDraftVersion] = useState("1.0");
  const [draftEffectiveDate, setDraftEffectiveDate] = useState("");
  const [draftStatus, setDraftStatus] = useState<PolicyStatus>("draft");
  const [draftContent, setDraftContent] = useState("");
  const [dirtyPolicy, setDirtyPolicy] = useState(false);
  const [dirtySettings, setDirtySettings] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [subTab, setSubTab] = useState<"editor" | "compliance">("editor");

  const hydrateEditor = useCallback((record: PolicyRecord) => {
    setSelectedSlug(record.slug);
    setDraftTitle(record.title);
    setDraftShortDesc(record.short_description);
    setDraftVersion(record.version);
    setDraftEffectiveDate(record.effective_date || "");
    setDraftStatus(record.status);
    setDraftContent(record.content);
    setDirtyPolicy(false);
  }, []);

  const loadPolicies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/policies");
      if (!res.ok) {
        onToast("Could not load policies from server.", "rose");
        return;
      }
      const data = await res.json();
      const list = (data.policies || []) as PolicyRecord[];
      setPolicies(list);
      setPolicySettings(data.policySettings || DEFAULT_POLICY_SETTINGS);
      if (data.storeSettings) setStoreSettings(data.storeSettings);
      setTableReady(Boolean(data.tableReady));
      const initial = list.find((p) => p.slug === "terms-and-conditions") || list[0];
      if (initial) hydrateEditor(initial);
    } catch {
      onToast("Network error while loading policies.", "rose");
    } finally {
      setLoading(false);
    }
  }, [hydrateEditor, onToast]);

  useEffect(() => {
    loadPolicies();
  }, [loadPolicies]);

  const handleSelectPolicy = (record: PolicyRecord) => {
    if (dirtyPolicy && !window.confirm("You have unsaved changes on the current policy. Switch anyway?")) {
      return;
    }
    hydrateEditor(record);
  };

  const handleSavePolicy = async (statusOverride?: PolicyStatus) => {
    const targetStatus = statusOverride || draftStatus;
    if (
      statusOverride === "published" &&
      !window.confirm(
        `Publish "${draftTitle}" (v${draftVersion})? Customers will immediately see this live policy.`
      )
    ) {
      return;
    }
    setSavingPolicy(true);
    try {
      const res = await fetch("/api/admin/policies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "policy",
          slug: selectedSlug,
          title: draftTitle,
          short_description: draftShortDesc,
          content: draftContent,
          version: draftVersion,
          status: targetStatus,
          effective_date: draftEffectiveDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(data.error || "Failed to save policy.", "rose");
        return;
      }
      const updated = data.policy as PolicyRecord;
      setPolicies((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      hydrateEditor(updated);
      setTableReady(true);
      onToast(
        targetStatus === "published"
          ? `Published ${updated.title} (v${updated.version})`
          : `Saved draft for ${updated.title}`,
        "emerald"
      );
    } catch {
      onToast("Network error while saving policy.", "rose");
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/policies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "settings",
          ...policySettings,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(data.error || "Failed to save compliance settings.", "rose");
        return;
      }
      setPolicySettings(data.policySettings);
      setDirtySettings(false);
      setTableReady(true);
      onToast("Return, refund & grievance officer details saved.", "emerald");
    } catch {
      onToast("Network error while saving settings.", "rose");
    } finally {
      setSavingSettings(false);
    }
  };

  const publishedCount = policies.filter((p) => p.status === "published").length;
  const previewRendered = storeSettings
    ? interpolatePolicyContent(draftContent, storeSettings, policySettings)
    : draftContent;

  if (loading) {
    return (
      <div className="glass-panel rounded-3xl p-10 flex items-center justify-center gap-3 text-sm text-[#d4af37]">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading Policy Management...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#d4af37]">
            <ShieldCheck className="h-4 w-4" /> Legal &amp; Compliance
          </div>
          <h2 className="font-display text-2xl text-gold-gradient mt-1">
            Policy Management
          </h2>
          <p className="text-xs text-[#a5a095] mt-1">
            {publishedCount} of {policies.length} policies published • Drafts remain hidden from customers until published.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("editor")}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              subTab === "editor"
                ? "bg-[#d4af37] text-[#09090b]"
                : "border border-[#d4af37]/30 text-[#f1d78a] hover:bg-[#d4af37]/10"
            }`}
          >
            <FileText className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
            Policies ({policies.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("compliance")}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              subTab === "compliance"
                ? "bg-[#d4af37] text-[#09090b]"
                : "border border-[#d4af37]/30 text-[#f1d78a] hover:bg-[#d4af37]/10"
            }`}
          >
            <ShieldCheck className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
            Return &amp; Grievance Settings
          </button>
        </div>
      </div>

      {!tableReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <div>
            <p className="font-semibold">Database Migration Required Before Saving</p>
            <p className="mt-1 text-amber-200/90">
              Run <code className="rounded bg-black/40 px-1.5 py-0.5">supabase/migrations/006_website_policies.sql</code> in your Supabase SQL Editor to enable persistent policy storage, publishing, and acceptance logging. Previewing the 8 default draft templates still works right now.
            </p>
          </div>
        </div>
      )}

      {subTab === "editor" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Policy List */}
          <aside className="lg:col-span-4 space-y-2">
            {policies.map((p) => {
              const active = p.slug === selectedSlug;
              const isPublished = p.status === "published";
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => handleSelectPolicy(p)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                    active
                      ? "border-[#d4af37]/70 bg-[#18150f] shadow-[0_0_24px_-12px_rgba(212,175,55,0.65)]"
                      : "border-white/10 bg-[#0f0f13]/80 hover:border-[#d4af37]/35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#f8f5ee] truncate">{p.title}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                        isPublished
                          ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                          : "border border-amber-400/40 bg-amber-500/15 text-amber-200"
                      }`}
                    >
                      {isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#9b9486]">
                    <span>/{p.slug}</span>
                    <span>v{p.version}</span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Policy Editor */}
          <section className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d4af37]/20 pb-4">
              <div>
                <h3 className="font-display text-xl text-[#f1d78a]">{draftTitle || selectedSlug}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#9f988b]">
                  <Link
                    href={`/${selectedSlug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[#d4af37] hover:underline"
                  >
                    Open /{selectedSlug} <ExternalLink className="h-3 w-3" />
                  </Link>
                  {dirtyPolicy && (
                    <span className="rounded-full border border-amber-400/40 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-200">
                      Unsaved changes
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </button>
                <button
                  type="button"
                  disabled={savingPolicy}
                  onClick={() => handleSavePolicy("draft")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/12 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" /> Save Draft
                </button>
                <button
                  type="button"
                  disabled={savingPolicy}
                  onClick={() => handleSavePolicy("published")}
                  className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:opacity-50 cursor-pointer"
                >
                  {savingPolicy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Globe className="h-3.5 w-3.5" />
                  )}
                  {draftStatus === "published" ? "Update Live" : "Publish"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                  Policy Title
                </label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    setDirtyPolicy(true);
                  }}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                  Meta / Short Description
                </label>
                <input
                  type="text"
                  value={draftShortDesc}
                  onChange={(e) => {
                    setDraftShortDesc(e.target.value);
                    setDirtyPolicy(true);
                  }}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                  Version
                </label>
                <input
                  type="text"
                  value={draftVersion}
                  onChange={(e) => {
                    setDraftVersion(e.target.value);
                    setDirtyPolicy(true);
                  }}
                  placeholder="1.0"
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                  Effective Date
                </label>
                <input
                  type="date"
                  value={draftEffectiveDate}
                  onChange={(e) => {
                    setDraftEffectiveDate(e.target.value);
                    setDirtyPolicy(true);
                  }}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] uppercase tracking-[0.16em] text-[#d4af37]">
                  Policy Content (Markdown Subset)
                </label>
                <span className="text-[10px] text-[#9b9486]">
                  Supports ## Headings, - Bullets, 1. Lists, **Bold**, &gt; Notes
                </span>
              </div>
              <textarea
                rows={16}
                value={draftContent}
                onChange={(e) => {
                  setDraftContent(e.target.value);
                  setDirtyPolicy(true);
                }}
                className="w-full rounded-2xl border border-[#d4af37]/25 bg-[#0b0b0f] p-4 font-mono text-xs leading-6 text-[#e7e1d4] focus:border-[#f1d78a] focus:outline-none"
              />
              <p className="mt-2 text-[11px] text-[#9b9486]">
                Placeholders like <code className="text-[#f1d78a]">{"{{PHONE}}"}</code>,{" "}
                <code className="text-[#f1d78a]">{"{{ADDRESS}}"}</code>,{" "}
                <code className="text-[#f1d78a]">{"{{RETURN_WINDOW}}"}</code>, and{" "}
                <code className="text-[#f1d78a]">{"{{GRIEVANCE_NAME}}"}</code> auto-fill from Store Settings and Return &amp; Grievance Settings.
              </p>
            </div>
          </section>
        </div>
      )}

      {subTab === "compliance" && (
        <form onSubmit={handleSaveSettings} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d4af37]/20 pb-4">
            <div>
              <h3 className="font-display text-xl text-[#f1d78a]">
                Return Windows, Legal Entity &amp; Grievance Officer
              </h3>
              <p className="text-xs text-[#a5a095] mt-1">
                Leave optional fields blank until confirmed — blank values display honestly as &ldquo;Pending store owner confirmation&rdquo;.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {dirtySettings && (
                <span className="rounded-full border border-amber-400/40 bg-amber-500/12 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200">
                  Unsaved changes
                </span>
              )}
              <button
                type="submit"
                disabled={savingSettings}
                className="btn-gold-shimmer inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Save Settings
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Legal Business Name
              </label>
              <input
                type="text"
                value={policySettings.legal_business_name}
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, legal_business_name: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                GST Number (Optional — Leave Blank If Unconfirmed)
              </label>
              <input
                type="text"
                value={policySettings.gst_number}
                placeholder="Not entered"
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, gst_number: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Return Window (Days — Blank = Pending)
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={policySettings.return_window_days ?? ""}
                placeholder="e.g. 7 (or leave blank)"
                onChange={(e) => {
                  setPolicySettings({
                    ...policySettings,
                    return_window_days: e.target.value === "" ? null : Number(e.target.value),
                  });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Exchange Window (Days — Blank = Pending)
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={policySettings.exchange_window_days ?? ""}
                placeholder="e.g. 7 (or leave blank)"
                onChange={(e) => {
                  setPolicySettings({
                    ...policySettings,
                    exchange_window_days: e.target.value === "" ? null : Number(e.target.value),
                  });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Refund Processing Timeline
              </label>
              <input
                type="text"
                value={policySettings.refund_processing_days}
                placeholder="e.g. Cash same day in-store; UPI/card 5-7 business days"
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, refund_processing_days: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Legal Jurisdiction
              </label>
              <input
                type="text"
                value={policySettings.jurisdiction_city}
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, jurisdiction_city: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Grievance Officer Name
              </label>
              <input
                type="text"
                value={policySettings.grievance_officer_name}
                placeholder="Enter full name"
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, grievance_officer_name: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Grievance Officer Designation
              </label>
              <input
                type="text"
                value={policySettings.grievance_officer_designation}
                placeholder="e.g. Store Owner / Grievance Officer"
                onChange={(e) => {
                  setPolicySettings({
                    ...policySettings,
                    grievance_officer_designation: e.target.value,
                  });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Grievance Officer Email
              </label>
              <input
                type="email"
                value={policySettings.grievance_officer_email}
                placeholder="Defaults to Store Email if blank"
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, grievance_officer_email: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Grievance Officer Phone
              </label>
              <input
                type="text"
                value={policySettings.grievance_officer_phone}
                placeholder="Defaults to Store Phone if blank"
                onChange={(e) => {
                  setPolicySettings({ ...policySettings, grievance_officer_phone: e.target.value });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Complaint Acknowledgement (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={720}
                value={policySettings.grievance_ack_hours}
                onChange={(e) => {
                  setPolicySettings({
                    ...policySettings,
                    grievance_ack_hours: Number(e.target.value) || 48,
                  });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#d4af37] mb-1.5">
                Complaint Resolution Timeline (Days)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={policySettings.grievance_resolution_days}
                onChange={(e) => {
                  setPolicySettings({
                    ...policySettings,
                    grievance_resolution_days: Number(e.target.value) || 30,
                  });
                  setDirtySettings(true);
                }}
                className="w-full rounded-xl border border-[#d4af37]/25 bg-[#0f0f13] px-3.5 py-2.5 text-sm text-[#f8f5ee] focus:border-[#f1d78a] focus:outline-none"
              />
            </div>
          </div>
        </form>
      )}

      {/* Preview Modal */}
      {previewOpen && (
        <div
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-3xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#d4af37]/20 pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f1d78a]">
                  Live Preview • Version {draftVersion} • {draftStatus}
                </span>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl text-gold-gradient">
                  {draftTitle}
                </h3>
                {draftShortDesc && (
                  <p className="mt-1 text-xs text-[#a8a194]">{draftShortDesc}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
                className="rounded-full border border-white/15 p-2 text-[#f1d78a] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SafePolicyRenderer content={previewRendered} />
          </div>
        </div>
      )}
    </div>
  );
}
