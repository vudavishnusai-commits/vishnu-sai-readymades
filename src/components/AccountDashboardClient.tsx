"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Heart,
  Loader2,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  KeyRound,
  AlertCircle,
} from "lucide-react";
import type { AuthenticatedMember } from "@/lib/supabase-auth";
import { useStore } from "./StoreProvider";

export function AccountDashboardClient({
  member,
}: {
  member: AuthenticatedMember;
}) {
  const { wishlist, bagCount } = useStore();
  const [signingOut, setSigningOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [mfaSetup, setMfaSetup] = useState<{
    factorId: string;
    qrCode: string | null;
    secret: string | null;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaEnabled, setMfaEnabled] = useState(member.mfaEnabled);
  const [busyMfa, setBusyMfa] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/login?status=signed_out");
    } finally {
      setSigningOut(false);
    }
  };

  const initials = (member.fullName || member.email || "V")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "V";

  const startMfaEnroll = async () => {
    setBusyMfa(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enroll", friendlyName: "VSR Authenticator" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "err", text: data.error || "Unable to start 2FA enrollment." });
        return;
      }
      setMfaSetup({
        factorId: data.factorId,
        qrCode: data.qrCode,
        secret: data.secret,
      });
    } catch {
      setMsg({ tone: "err", text: "Network error starting 2FA enrollment." });
    } finally {
      setBusyMfa(false);
    }
  };

  const confirmMfaEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaSetup) return;
    setBusyMfa(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          factorId: mfaSetup.factorId,
          code: mfaCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "err", text: data.error || "Invalid verification code." });
        return;
      }
      setMfaEnabled(true);
      setMfaSetup(null);
      setMfaCode("");
      setMsg({ tone: "ok", text: "Two-factor authentication is now enabled." });
    } finally {
      setBusyMfa(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-28 pb-20 space-y-6">
      <div className="glass-panel rounded-3xl border-[#d4af37]/30 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          {member.avatarUrl && !avatarFailed ? (
            <img
              src={member.avatarUrl}
              alt={member.fullName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-14 w-14 sm:h-16 sm:w-16 rounded-full border-2 border-[#d4af37]/60 object-cover shrink-0 shadow-[0_8px_24px_-8px_rgba(212,175,55,0.45)]"
            />
          ) : (
            <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border-2 border-[#d4af37]/50 bg-gradient-to-br from-[#1d170c] to-[#0f1629] font-display text-lg font-semibold text-[#f1d78a] shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 bg-[#10203d]/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f1d78a]">
              <ShieldCheck className="h-3 w-3" />
              MEMBER ACCOUNT
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl text-[#faf7f0] truncate">
              Welcome, {member.fullName}
            </h1>
            <p className="mt-0.5 text-sm text-[#a8b6cf] truncate">{member.email}</p>
            <p className="mt-1 text-xs text-emerald-300 inline-flex flex-wrap items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              {member.emailConfirmed ? "Verified Email" : "Verification Pending"} • Sign-in:{" "}
              {member.provider === "google" ? "Google" : "Email"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/wishlist"
          className="glass-panel rounded-2xl p-6 hover:border-[#d4af37]/60 transition-all flex items-center justify-between"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#d4af37]">Saved Styles</p>
            <p className="mt-1 font-display text-2xl text-[#faf7f0]">{wishlist.length}</p>
            <p className="text-xs text-[#a8a194]">Wishlist items</p>
          </div>
          <Heart className="h-7 w-7 text-[#d4af37]" />
        </Link>

        <Link
          href="/enquiry-bag"
          className="glass-panel rounded-2xl p-6 hover:border-[#d4af37]/60 transition-all flex items-center justify-between"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#d4af37]">Enquiry Bag</p>
            <p className="mt-1 font-display text-2xl text-[#faf7f0]">{bagCount}</p>
            <p className="text-xs text-[#a8a194]">Pieces ready for WhatsApp</p>
          </div>
          <ShoppingBag className="h-7 w-7 text-[#d4af37]" />
        </Link>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg text-[#faf7f0] flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#d4af37]" />
              Two-Factor Authentication (Optional 2FA)
            </h2>
            <p className="mt-1 text-xs text-[#a8b6cf]">
              Protect your account with a 6-digit authenticator app code.
            </p>
          </div>
          {mfaEnabled ? (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-3 py-1 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Enabled
            </span>
          ) : (
            <button
              type="button"
              onClick={startMfaEnroll}
              disabled={busyMfa || Boolean(mfaSetup)}
              className="btn-outline-gold w-fit rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              {busyMfa ? "Preparing..." : "Enable 2FA"}
            </button>
          )}
        </div>

        {msg && (
          <div
            className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${
              msg.tone === "ok"
                ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
                : "border-rose-400/35 bg-rose-500/10 text-rose-200"
            }`}
          >
            {msg.tone === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {msg.text}
          </div>
        )}

        {mfaSetup && (
          <form onSubmit={confirmMfaEnroll} className="space-y-4 border-t border-white/10 pt-4">
            {mfaSetup.qrCode && (
              <div className="flex justify-center">
                <img
                  src={mfaSetup.qrCode}
                  alt="Scan this QR code with your authenticator app"
                  className="h-44 w-44 rounded-xl bg-white p-2"
                />
              </div>
            )}
            {mfaSetup.secret && (
              <p className="text-center text-xs text-[#b6c5df] break-all">
                Setup key: <code className="font-mono text-[#f1d78a]">{mfaSetup.secret}</code>
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 max-w-sm mx-auto">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                className="flex-1 rounded-xl border border-[#d4af37]/30 bg-[#0b1222] px-4 py-2.5 text-center text-sm tracking-[0.25em] text-white focus:border-[#d4af37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyMfa || mfaCode.length !== 6}
                className="btn-gold-shimmer rounded-xl px-5 py-2.5 text-xs uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer"
              >
                Verify
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
