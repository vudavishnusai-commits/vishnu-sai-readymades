import Link from "next/link";
import type { Metadata } from "next";
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  FileText,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { getStoreSettings } from "@/lib/db";
import {
  POLICY_NAV_ITEMS,
  extractPolicyHeadings,
  interpolatePolicyContent,
  type PolicySlug,
} from "@/lib/policies";
import { getPolicySettings, getPublicPolicyBySlug } from "@/lib/policies-db";
import { SafePolicyRenderer } from "./SafePolicyRenderer";
import { PolicyPageActions } from "./PolicyPageActions";

export async function generatePolicyMetadata(slug: PolicySlug): Promise<Metadata> {
  const policy = await getPublicPolicyBySlug(slug);
  return {
    title: policy.title,
    description: policy.short_description,
    alternates: { canonical: `/${slug}` },
    openGraph: {
      title: `${policy.title} | Vishnu Sai Readymades`,
      description: policy.short_description,
      url: `/${slug}`,
      type: "article",
    },
  };
}

function formatPolicyDate(raw: string | null | undefined): string {
  if (!raw) return "Pending publication";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function PolicyPageShell({ slug }: { slug: PolicySlug }) {
  const [policy, policySettingsState, storeSettings] = await Promise.all([
    getPublicPolicyBySlug(slug),
    getPolicySettings(),
    getStoreSettings(),
  ]);

  const renderedContent = interpolatePolicyContent(
    policy.content,
    storeSettings,
    policySettingsState.settings
  );
  const headings = extractPolicyHeadings(renderedContent);
  const isPublished = policy.status === "published";
  const customerServiceLinks = POLICY_NAV_ITEMS.filter((i) => i.group === "customer_service");
  const legalLinks = POLICY_NAV_ITEMS.filter((i) => i.group === "legal");

  return (
    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-24 print:pt-6 print:pb-8">
      {/* Subtle Ambient Gold Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 mx-auto h-64 max-w-3xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.10),transparent_70%)] blur-2xl print:hidden"
      />

      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="relative mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[#a59d8d] print:hidden"
      >
        <Link href="/" className="hover:text-[#f1d78a] transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#d4af37]/60" />
        <span className="text-[#a59d8d]">Policies</span>
        <ChevronRight className="h-3.5 w-3.5 text-[#d4af37]/60" />
        <span className="text-[#f1d78a] font-medium">{policy.title}</span>
      </nav>

      {/* Hero Header Card */}
      <header className="relative glass-panel rounded-3xl p-6 sm:p-9 mb-8 space-y-5 border border-[#d4af37]/25 animate-vsr-fade print:border-neutral-300 print:bg-white print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f1d78a] print:border-neutral-400 print:text-black">
            <Scale className="h-3 w-3" /> {storeSettings.store_name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#cec7b8] print:border-neutral-400 print:text-black">
            <FileText className="h-3 w-3 text-[#d4af37]" /> Version {policy.version}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
              isPublished
                ? "border border-emerald-400/35 bg-emerald-500/12 text-emerald-200"
                : "border border-amber-400/40 bg-amber-500/12 text-amber-200"
            } print:border-neutral-400 print:text-black`}
          >
            <ShieldCheck className="h-3 w-3" />
            {isPublished ? "Published Policy" : "Draft • Pending Owner Review"}
          </span>
        </div>

        <div className="space-y-2.5">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl tracking-wide text-gold-gradient print:text-black">
            {policy.title}
          </h1>
          <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[#bdb5a5] print:text-neutral-700">
            {policy.short_description}
          </p>
        </div>

        <div className="flex flex-col gap-4 border-t border-[#d4af37]/15 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#a59d8d] print:text-neutral-700">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#d4af37]" />
              Last Updated: <strong className="text-[#e7e1d4] print:text-black">{formatPolicyDate(policy.updated_at || policy.effective_date)}</strong>
            </span>
            {policy.effective_date && (
              <span>
                Effective: <strong className="text-[#e7e1d4] print:text-black">{formatPolicyDate(policy.effective_date)}</strong>
              </span>
            )}
          </div>
          <PolicyPageActions policyTitle={policy.title} />
        </div>
      </header>

      {/* Draft Notice Banner */}
      {!isPublished && (
        <div className="mb-8 flex items-start gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 sm:p-5 text-xs sm:text-sm leading-relaxed text-amber-100 print:border-neutral-400 print:bg-neutral-100 print:text-black">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300 print:text-black" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200 print:text-black">
              Draft Policy — Pending Store Owner Review &amp; Publication
            </p>
            <p className="text-amber-100/85 print:text-neutral-800">
              This policy is currently displayed as a structured draft for transparency and may contain items marked{" "}
              <span className="font-semibold">Pending store owner confirmation</span>. Please confirm final store terms directly with our Ongole showroom team before purchasing.
            </p>
          </div>
        </div>
      )}

      {/* Main Content + Sticky Table of Contents */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Table of Contents */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4 print:hidden">
          {headings.length > 0 && (
            <details
              open
              className="glass-panel rounded-2xl border border-[#d4af37]/20 p-5 group"
            >
              <summary className="cursor-pointer list-none font-display text-xs uppercase tracking-[0.2em] text-[#f1d78a] flex items-center justify-between">
                Table of Contents
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
              </summary>
              <ul className="mt-3.5 space-y-2 border-t border-white/10 pt-3 text-xs text-[#b7b0a2]">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="block rounded-lg px-2 py-1 hover:bg-[#d4af37]/10 hover:text-[#f1d78a] transition-colors"
                    >
                      {h.title}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {/* Policy Section Navigation */}
          <div className="glass-panel rounded-2xl border border-white/10 p-5 space-y-4 hidden lg:block">
            <div>
              <p className="font-display text-[11px] uppercase tracking-[0.18em] text-[#f1d78a] mb-2.5">
                Customer Service
              </p>
              <ul className="space-y-1.5 text-xs">
                {customerServiceLinks.map((item) => {
                  const active = item.slug === slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={item.href}
                        className={`block rounded-lg px-2.5 py-1.5 transition-colors ${
                          active
                            ? "bg-[#d4af37]/15 text-[#f1d78a] font-medium border border-[#d4af37]/30"
                            : "text-[#a8a194] hover:text-[#f1d78a] hover:bg-white/5"
                        }`}
                      >
                        {item.shortTitle}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="border-t border-white/10 pt-4">
              <p className="font-display text-[11px] uppercase tracking-[0.18em] text-[#f1d78a] mb-2.5">
                Legal Information
              </p>
              <ul className="space-y-1.5 text-xs">
                {legalLinks.map((item) => {
                  const active = item.slug === slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={item.href}
                        className={`block rounded-lg px-2.5 py-1.5 transition-colors ${
                          active
                            ? "bg-[#d4af37]/15 text-[#f1d78a] font-medium border border-[#d4af37]/30"
                            : "text-[#a8a194] hover:text-[#f1d78a] hover:bg-white/5"
                        }`}
                      >
                        {item.shortTitle}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </aside>

        {/* Policy Body */}
        <article className="lg:col-span-8 xl:col-span-9 glass-panel rounded-3xl border border-[#d4af37]/20 p-6 sm:p-10 space-y-6 print:border-0 print:bg-white print:p-0 print:shadow-none">
          <SafePolicyRenderer content={renderedContent} />

          {/* Mobile Cross-Links */}
          <div className="border-t border-[#d4af37]/20 pt-6 lg:hidden print:hidden">
            <p className="font-display text-xs uppercase tracking-[0.18em] text-[#f1d78a] mb-3">
              Other Store Policies
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {POLICY_NAV_ITEMS.filter((i) => i.slug !== slug).map((item) => (
                <Link
                  key={item.slug}
                  href={item.href}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#d6cfc0] hover:border-[#d4af37]/40 hover:text-[#f1d78a] transition-colors"
                >
                  {item.title}
                </Link>
              ))}
            </div>
          </div>

          <div className="border-t border-[#d4af37]/15 pt-5 text-[11px] leading-relaxed text-[#8f897d] print:text-neutral-600">
            Note: Policy drafts are prepared with consideration for applicable Indian laws, including the Consumer Protection Act, 2019, Consumer Protection (E-Commerce) Rules, 2020, Digital Personal Data Protection Act, 2023, and Legal Metrology requirements where applicable. These pages are informational and do not constitute formal legal advice; final legal compliance should be verified by the store owner or qualified legal counsel.
          </div>
        </article>
      </div>
    </div>
  );
}
