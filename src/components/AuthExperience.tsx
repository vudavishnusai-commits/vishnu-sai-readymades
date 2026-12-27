"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

type AuthMode = "login" | "register" | "forgot" | "verify" | "mfa";

async function postAuthJson(
  url: string,
  payload: Record<string, unknown>
): Promise<{
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
  networkError: boolean;
  timedOut: boolean;
}> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const text = await res.text();
      let data: Record<string, unknown> = {};
      if (text) {
        try {
          data = JSON.parse(text) as Record<string, unknown>;
        } catch {
          data = {};
        }
      }
      return { ok: res.ok, status: res.status, data, networkError: false, timedOut: false };
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      if (!isAbort && attempt === 0) {
        await new Promise((r) => window.setTimeout(r, 400));
        continue;
      }
      return {
        ok: false,
        status: 0,
        data: {},
        networkError: !isAbort,
        timedOut: isAbort,
      };
    } finally {
      window.clearTimeout(timer);
    }
  }
  return { ok: false, status: 0, data: {}, networkError: true, timedOut: false };
}

interface FloatingInputProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  icon: React.ReactNode;
  autoComplete?: string;
  required?: boolean;
  dark: boolean;
  rightSlot?: React.ReactNode;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
}

function FloatingInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  icon,
  autoComplete,
  required = true,
  dark,
  rightSlot,
  inputMode,
  maxLength,
}: FloatingInputProps) {
  return (
    <div className="relative">
      <span
        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
          dark ? "text-[#8ea6d0]" : "text-[#4c628a]"
        }`}
      >
        {icon}
      </span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoCapitalize={type === "email" || id === "login-identifier" ? "none" : undefined}
        autoCorrect={type === "email" || id === "login-identifier" ? "off" : undefined}
        spellCheck={type === "email" || id === "login-identifier" ? false : undefined}
        placeholder=" "
        autoComplete={autoComplete}
        required={required}
        inputMode={inputMode}
        maxLength={maxLength}
        className={`peer w-full rounded-xl border pl-11 ${
          rightSlot ? "pr-11" : "pr-4"
        } pt-5 pb-2 text-sm outline-none transition-all duration-200 ${
          dark
            ? "border-[#2a3f68]/70 bg-[#080f1e]/80 text-[#f5f7fc] focus:border-[#d4af37] focus:bg-[#0b152a] focus:ring-2 focus:ring-[#d4af37]/20"
            : "border-[#c7d2e6] bg-white/85 text-[#0f1d38] focus:border-[#b08a24] focus:bg-white focus:ring-2 focus:ring-[#c49a30]/20"
        }`}
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-11 top-1/2 -translate-y-1/2 text-xs transition-all duration-200 origin-left peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:tracking-[0.12em] peer-focus:uppercase peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:tracking-[0.12em] peer-[:not(:placeholder-shown)]:uppercase ${
          dark
            ? "text-[#92a3c2] peer-focus:text-[#f1d78a] peer-[:not(:placeholder-shown)]:text-[#d4af37]"
            : "text-[#586b8c] peer-focus:text-[#9c7615] peer-[:not(:placeholder-shown)]:text-[#8e6d17]"
        }`}
      >
        {label}
      </label>
      {rightSlot && (
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightSlot}</div>
      )}
    </div>
  );
}

function getPasswordStrength(pw: string) {
  const checks = [
    { label: "8+ characters", ok: pw.length >= 8 },
    { label: "Uppercase letter", ok: /[A-Z]/.test(pw) },
    { label: "Lowercase letter", ok: /[a-z]/.test(pw) },
    { label: "Number", ok: /\d/.test(pw) },
    { label: "Special symbol", ok: /[^A-Za-z0-9]/.test(pw) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const level =
    score <= 1 ? "Weak" : score <= 3 ? "Fair" : score === 4 ? "Good" : "Strong";
  const barCount = pw.length === 0 ? 0 : Math.min(4, Math.max(1, score - 1));
  const tone =
    barCount <= 1
      ? "bg-rose-500"
      : barCount === 2
      ? "bg-amber-400"
      : barCount === 3
      ? "bg-sky-400"
      : "bg-emerald-400";
  return { checks, score, level, barCount, tone };
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.94H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.31A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.59l4 3.1C6.24 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

export function AuthExperience({
  initialMode = "login",
  authConfigured,
  googleEnabled = false,
  storeName,
}: {
  initialMode?: "login" | "register";
  authConfigured: boolean;
  googleEnabled?: boolean;
  storeName: string;
}) {
  const searchParams = useSearchParams();
  const nextPath = searchParams?.get("next") || "";
  const inFlightRef = useRef(false);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [dark, setDark] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lockedNotice, setLockedNotice] = useState(false);

  // Login fields
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Registration fields
  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Recovery & MFA fields
  const [recoverEmail, setRecoverEmail] = useState("");
  const [verifiedTargetEmail, setVerifiedTargetEmail] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  const strength = useMemo(() => getPasswordStrength(regPassword), [regPassword]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vsr_auth_theme");
      if (saved === "light") setDark(false);
      else if (saved === "dark") setDark(true);
    } catch {}
  }, []);

  useEffect(() => {
    const errParam = searchParams?.get("error");
    const statusParam = searchParams?.get("status");
    if (errParam === "oauth_unconfigured") {
      setError("Google Sign-In is not enabled yet. Please sign in with your email and password.");
    } else if (errParam === "oauth_cancelled") {
      setError("Google Sign-In was cancelled. You can try again or use your email and password.");
    } else if (errParam === "oauth_failed") {
      setError("Google Sign-In could not be completed. Please try again.");
    }
    if (statusParam === "verified") {
      setSuccess("Email verified successfully. You can now sign in.");
    } else if (statusParam === "expired") {
      setError("Your session expired due to inactivity. Please sign in again.");
    } else if (statusParam === "signed_out") {
      setSuccess("You have been signed out safely.");
    }
  }, [searchParams]);

  const toggleTheme = () => {
    setDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("vsr_auth_theme", next ? "dark" : "light");
      } catch {}
      return next;
    });
  };

  const switchMode = (next: AuthMode) => {
    setError("");
    setSuccess("");
    setLockedNotice(false);
    setMode(next);
  };

  const handleGoogleSignIn = () => {
    if (loading || googleLoading) return;
    setError("");
    setSuccess("");
    setLockedNotice(false);
    if (!googleEnabled) {
      setError(
        "Google Sign-In is not enabled in Supabase yet. Please complete the Google Cloud Console + Supabase OAuth setup or sign in with your email and password."
      );
      return;
    }
    setGoogleLoading(true);
    const target = `/api/auth/google${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;
    window.location.assign(target);
  };

  const renderGoogleDividerAndButton = () => (
    <>
      <div className="relative my-5 flex items-center">
        <div className={`flex-1 h-px ${dark ? "bg-[#243960]" : "bg-[#d4ddec]"}`} />
        <span
          className={`px-3 text-[10px] font-semibold uppercase tracking-[0.22em] ${
            dark ? "text-[#8ea3c9]" : "text-[#6a7fa3]"
          }`}
        >
          OR
        </span>
        <div className={`flex-1 h-px ${dark ? "bg-[#243960]" : "bg-[#d4ddec]"}`} />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading || googleLoading}
        aria-busy={googleLoading}
        className={`group flex w-full items-center justify-center gap-2.5 rounded-xl border py-3 text-xs sm:text-[13px] font-semibold tracking-[0.04em] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
          dark
            ? "border-[#d4af37]/30 bg-[#0d0d12]/90 text-[#f5f3ee] hover:border-[#d4af37]/80 hover:bg-[#171510] hover:shadow-[0_0_24px_-8px_rgba(212,175,55,0.45)]"
            : "border-[#c7d2e6] bg-white text-[#102241] hover:border-[#b08a24] hover:bg-[#f7f9fc]"
        }`}
      >
        {googleLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" />
            <span>Connecting to Google...</span>
          </>
        ) : (
          <>
            <span className="transition-transform duration-200 group-hover:scale-110">
              <GoogleIcon />
            </span>
            <span>Continue with Google</span>
          </>
        )}
      </button>
    </>
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || inFlightRef.current) return;
    inFlightRef.current = true;
    setError("");
    setSuccess("");
    setLockedNotice(false);
    setLoading(true);
    try {
      const result = await postAuthJson("/api/auth/login", {
        identifier: loginId.trim(),
        password: loginPassword,
        rememberMe,
        next: nextPath || undefined,
      });
      if (result.timedOut) {
        setError("The request took too long to respond. Please check your connection and try again.");
        return;
      }
      if (result.networkError) {
        setError("Unable to connect right now. Please check your internet connection and try again.");
        return;
      }
      const data = result.data;
      if (!result.ok) {
        if (data.locked || result.status === 429) setLockedNotice(true);
        const msg =
          typeof data.error === "string" && data.error.trim()
            ? data.error
            : result.status >= 500
              ? "Sign-in service is temporarily busy. Please try again in a moment."
              : "Invalid email or password.";
        setError(msg);
        return;
      }
      if (data.mfaRequired && typeof data.factorId === "string") {
        setMfaFactorId(data.factorId);
        setMode("mfa");
        setSuccess("Enter the 6-digit code from your authenticator app.");
        return;
      }
      setSuccess("Signed in successfully. Redirecting...");
      const target =
        typeof data.redirectTo === "string" && data.redirectTo.startsWith("/")
          ? data.redirectTo
          : "/";
      // Full navigation ensures fresh HttpOnly cookies are sent immediately (no RSC redirect loops)
      window.location.assign(target);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || inFlightRef.current) return;
    setError("");
    setSuccess("");

    if (regPassword !== regConfirm) {
      setError("Passwords do not match.");
      return;
    }
    if (strength.score < 5) {
      setError("Please satisfy all password strength requirements.");
      return;
    }
    if (!acceptTerms) {
      setError("Please read and agree to the Terms and Conditions and Privacy Policy.");
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      const result = await postAuthJson("/api/auth/register", {
        fullName: fullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        confirmPassword: regConfirm,
        acceptTerms,
      });
      if (result.timedOut || result.networkError) {
        setError("Unable to reach the server right now. Please check your connection and try again.");
        return;
      }
      const data = result.data;
      if (!result.ok) {
        setError(
          typeof data.error === "string" && data.error.trim()
            ? data.error
            : "Could not create your account. Please try again."
        );
        return;
      }
      setVerifiedTargetEmail(regEmail.trim());
      setSuccess(
        (typeof data.message === "string" && data.message) ||
          "Verification link sent. Please check your inbox to verify your email."
      );
      setMode("verify");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || inFlightRef.current) return;
    inFlightRef.current = true;
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const result = await postAuthJson("/api/auth/recover", {
        email: recoverEmail.trim(),
      });
      if (result.timedOut || result.networkError) {
        setError("Unable to connect right now. Please check your connection and try again.");
        return;
      }
      const data = result.data;
      if (!result.ok) {
        setError(
          typeof data.error === "string" && data.error.trim()
            ? data.error
            : "Could not send recovery email."
        );
        return;
      }
      setSuccess(
        (typeof data.message === "string" && data.message) ||
          "If an account exists for that email, a secure reset link has been sent."
      );
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || inFlightRef.current) return;
    inFlightRef.current = true;
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const result = await postAuthJson("/api/auth/mfa", {
        action: "verify",
        factorId: mfaFactorId,
        code: mfaCode.trim(),
        next: nextPath || undefined,
      });
      if (result.timedOut || result.networkError) {
        setError("Unable to verify right now. Please check your connection and try again.");
        return;
      }
      const data = result.data;
      if (!result.ok) {
        setError(
          typeof data.error === "string" && data.error.trim()
            ? data.error
            : "Invalid verification code."
        );
        return;
      }
      setSuccess("Two-factor verification successful. Redirecting...");
      const target =
        typeof data.redirectTo === "string" && data.redirectTo.startsWith("/")
          ? data.redirectTo
          : "/";
      window.location.assign(target);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const cardClasses = dark
    ? "border-[#d4af37]/24 bg-[#091224]/78 text-[#f5f7fc] shadow-[0_28px_80px_rgba(2,6,18,0.78),inset_0_1px_0_rgba(241,215,138,0.14)]"
    : "border-[#c7d2e6] bg-white/80 text-[#0f1d38] shadow-[0_24px_70px_rgba(15,29,56,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]";

  return (
    <div
      className={`relative min-h-dvh w-full overflow-x-clip flex flex-col justify-between transition-colors duration-300 auth-bg-animated ${
        dark ? "auth-bg-dark text-[#f5f7fc]" : "auth-bg-light text-[#0f1d38]"
      }`}
    >
      {/* Subtle architectural navy & gold light pools (GPU-only, zero blur lag) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -top-28 -left-28 h-[380px] w-[380px] rounded-full ${
          dark
            ? "bg-[radial-gradient(circle,rgba(37,83,168,0.28),transparent_68%)]"
            : "bg-[radial-gradient(circle,rgba(37,83,168,0.12),transparent_68%)]"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -bottom-28 -right-28 h-[380px] w-[380px] rounded-full ${
          dark
            ? "bg-[radial-gradient(circle,rgba(212,175,55,0.18),transparent_68%)]"
            : "bg-[radial-gradient(circle,rgba(196,154,48,0.18),transparent_68%)]"
        }`}
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
        <Link
          href="/"
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
            dark
              ? "border-[#2a3f68]/70 bg-[#0a1326]/70 text-[#dce6f7] hover:border-[#d4af37]/70 hover:text-[#f1d78a]"
              : "border-[#c7d2e6] bg-white/75 text-[#17294b] hover:border-[#b08a24]"
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Store
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
            dark
              ? "border-[#2a3f68]/70 bg-[#0a1326]/70 text-[#f1d78a] hover:border-[#d4af37]"
              : "border-[#c7d2e6] bg-white/80 text-[#13274a] hover:border-[#b08a24]"
          }`}
        >
          {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{dark ? "Light" : "Dark"}</span>
        </button>
      </header>

      {/* Main Centered Glassmorphism Auth Card */}
      <div className="relative z-10 mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-4 py-6 sm:py-10">
        <div
          className={`relative overflow-hidden rounded-3xl border backdrop-blur-md p-6 sm:p-8 transition-colors duration-300 ${cardClasses}`}
        >
          {/* Specular top gold hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4af37]/75 to-transparent"
          />

          {/* Brand Header */}
          <div className="mb-6 flex flex-col items-center text-center">
            <Link
              href="/"
              aria-label="Vishnu Sai Readymades Home"
              className="mb-3"
            >
              <BrandLogo compact idSuffix="auth" />
            </Link>
            <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-[0.06em]">
              {mode === "login"
                ? "Welcome Back"
                : mode === "register"
                ? "Create Account"
                : mode === "forgot"
                ? "Reset Password"
                : mode === "mfa"
                ? "Two-Factor Check"
                : "Verify Your Email"}
            </h1>
            <p
              className={`mt-1.5 text-xs sm:text-sm ${
                dark ? "text-[#9cb0d1]" : "text-[#4f648a]"
              }`}
            >
              {mode === "login"
                ? `Sign in to your ${storeName} account`
                : mode === "register"
                ? "Join for saved wishlists, alerts & faster enquiries"
                : mode === "forgot"
                ? "We'll send a secure recovery link to your inbox"
                : mode === "mfa"
                ? "Confirm your identity with your authenticator app"
                : "One final step to activate your account"}
            </p>
          </div>

          {/* Honest Provider Status Banner when Supabase Auth isn't configured yet */}
          {!authConfigured && (
            <div
              className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${
                dark
                  ? "border-[#d4af37]/35 bg-[#1a2234]/75 text-[#e8d9a8]"
                  : "border-amber-300 bg-amber-50 text-amber-900"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#d4af37]" />
              <div>
                <p className="font-semibold">Live Auth Provider Not Connected Yet</p>
                <p className={dark ? "text-[#b6c3db] mt-0.5" : "text-amber-800 mt-0.5"}>
                  This page uses real <strong>Supabase Auth</strong> (no dummy login). Add{" "}
                  <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                  to activate verified email, Google sign-in, and 2FA.
                </p>
              </div>
            </div>
          )}

          {/* Segmented Switcher (Login / Create Account) */}
          {(mode === "login" || mode === "register") && (
            <div
              className={`mb-6 grid grid-cols-2 rounded-xl border p-1 ${
                dark
                  ? "border-[#253a61]/80 bg-[#050b16]/80"
                  : "border-[#cfd9ea] bg-[#eef2f9]"
              }`}
            >
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-lg py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                  mode === "login"
                    ? "bg-gradient-to-r from-[#12264b] to-[#193566] text-[#f4dd96] shadow-[0_6px_18px_-8px_rgba(212,175,55,0.55)] border border-[#d4af37]/45"
                    : dark
                    ? "text-[#90a4c7] hover:text-white"
                    : "text-[#51668b] hover:text-[#0f1d38]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`rounded-lg py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                  mode === "register"
                    ? "bg-gradient-to-r from-[#12264b] to-[#193566] text-[#f4dd96] shadow-[0_6px_18px_-8px_rgba(212,175,55,0.55)] border border-[#d4af37]/45"
                    : dark
                    ? "text-[#90a4c7] hover:text-white"
                    : "text-[#51668b] hover:text-[#0f1d38]"
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Status Feedback Alerts */}
          {error && (
            <div
              role="alert"
              className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed animate-vsr-fade ${
                lockedNotice
                  ? "border-amber-400/45 bg-amber-500/12 text-amber-200"
                  : dark
                  ? "border-rose-400/40 bg-rose-500/12 text-rose-200"
                  : "border-rose-300 bg-rose-50 text-rose-800"
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div
              role="status"
              className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed animate-vsr-fade ${
                dark
                  ? "border-emerald-400/35 bg-emerald-500/12 text-emerald-200"
                  : "border-emerald-300 bg-emerald-50 text-emerald-800"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* LOGIN VIEW */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4 animate-vsr-fade">
              <FloatingInput
                id="login-identifier"
                label="Email address or username"
                type="text"
                autoComplete="username"
                value={loginId}
                onChange={setLoginId}
                icon={<Mail className="h-4 w-4" />}
                dark={dark}
              />

              <FloatingInput
                id="login-password"
                label="Password"
                type={showLoginPw ? "text" : "password"}
                autoComplete="current-password"
                value={loginPassword}
                onChange={setLoginPassword}
                icon={<Lock className="h-4 w-4" />}
                dark={dark}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((v) => !v)}
                    aria-label={showLoginPw ? "Hide password" : "Show password"}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                      dark
                        ? "text-[#92a3c2] hover:text-[#f1d78a]"
                        : "text-[#586b8c] hover:text-[#0f1d38]"
                    }`}
                  >
                    {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#d4af37]"
                  />
                  <span className={dark ? "text-[#b6c5df]" : "text-[#40557a]"}>
                    Remember me
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setRecoverEmail(loginId.includes("@") ? loginId : "");
                    switchMode("forgot");
                  }}
                  className={`font-medium transition-colors cursor-pointer ${
                    dark
                      ? "text-[#e5c976] hover:text-[#fff1c2]"
                      : "text-[#9c7615] hover:text-[#6f5209]"
                  }`}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {renderGoogleDividerAndButton()}

              <p
                className={`pt-2 text-center text-xs ${
                  dark ? "text-[#90a4c7]" : "text-[#51668b]"
                }`}
              >
                New to {storeName}?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className={`font-semibold underline underline-offset-4 cursor-pointer ${
                    dark ? "text-[#f1d78a] hover:text-white" : "text-[#8e6d17] hover:text-[#0f1d38]"
                  }`}
                >
                  Create an account
                </button>
              </p>
            </form>
          )}

          {/* REGISTRATION VIEW */}
          {mode === "register" && (
            <form onSubmit={handleRegister} className="space-y-4 animate-vsr-fade">
              <FloatingInput
                id="reg-name"
                label="Full name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={setFullName}
                icon={<User className="h-4 w-4" />}
                dark={dark}
              />

              <FloatingInput
                id="reg-email"
                label="Email address"
                type="email"
                autoComplete="email"
                value={regEmail}
                onChange={setRegEmail}
                icon={<Mail className="h-4 w-4" />}
                dark={dark}
              />

              <FloatingInput
                id="reg-password"
                label="Create password"
                type={showRegPw ? "text" : "password"}
                autoComplete="new-password"
                value={regPassword}
                onChange={setRegPassword}
                icon={<Lock className="h-4 w-4" />}
                dark={dark}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowRegPw((v) => !v)}
                    aria-label={showRegPw ? "Hide password" : "Show password"}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                      dark
                        ? "text-[#92a3c2] hover:text-[#f1d78a]"
                        : "text-[#586b8c] hover:text-[#0f1d38]"
                    }`}
                  >
                    {showRegPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              {/* Live Password Strength Meter */}
              {regPassword.length > 0 && (
                <div className="space-y-2 rounded-xl border border-[#2a3f68]/45 bg-[#060d1c]/45 p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={dark ? "text-[#9fb3d4]" : "text-[#4c628a]"}>
                      Password strength
                    </span>
                    <span
                      className={`font-semibold ${
                        strength.barCount <= 1
                          ? "text-rose-400"
                          : strength.barCount === 2
                          ? "text-amber-400"
                          : strength.barCount === 3
                          ? "text-sky-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {strength.level}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((seg) => (
                      <div
                        key={seg}
                        className={`h-1.5 rounded-full transition-colors ${
                          seg <= strength.barCount
                            ? strength.tone
                            : dark
                            ? "bg-[#1a2946]"
                            : "bg-[#d5deed]"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5 text-[10px]">
                    {strength.checks.map((c) => (
                      <span
                        key={c.label}
                        className={`inline-flex items-center gap-1 ${
                          c.ok
                            ? "text-emerald-400"
                            : dark
                            ? "text-[#7f93b8]"
                            : "text-[#63789c]"
                        }`}
                      >
                        <Check className="h-3 w-3 shrink-0" />
                        {c.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <FloatingInput
                id="reg-confirm"
                label="Confirm password"
                type={showRegPw ? "text" : "password"}
                autoComplete="new-password"
                value={regConfirm}
                onChange={setRegConfirm}
                icon={<KeyRound className="h-4 w-4" />}
                dark={dark}
              />

              <label className="flex items-start gap-2.5 text-[11px] leading-relaxed cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  required
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-[#d4af37]"
                />
                <span className={dark ? "text-[#a4b6d4]" : "text-[#4c628a]"}>
                  I have read and agree to the{" "}
                  <Link
                    href="/terms-and-conditions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`underline underline-offset-2 ${
                      dark ? "text-[#f1d78a]" : "text-[#8e6d17]"
                    }`}
                  >
                    Terms and Conditions
                  </Link>{" "}
                  and acknowledge the{" "}
                  <Link
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`underline underline-offset-2 ${
                      dark ? "text-[#f1d78a]" : "text-[#8e6d17]"
                    }`}
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Account <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {renderGoogleDividerAndButton()}

              <p
                className={`pt-1 text-center text-xs ${
                  dark ? "text-[#90a4c7]" : "text-[#51668b]"
                }`}
              >
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`font-semibold underline underline-offset-4 cursor-pointer ${
                    dark ? "text-[#f1d78a] hover:text-white" : "text-[#8e6d17] hover:text-[#0f1d38]"
                  }`}
                >
                  Sign in
                </button>
              </p>
            </form>
          )}

          {/* FORGOT PASSWORD VIEW */}
          {mode === "forgot" && (
            <form onSubmit={handleRecover} className="space-y-4 animate-vsr-fade">
              <FloatingInput
                id="recover-email"
                label="Registered email address"
                type="email"
                autoComplete="email"
                value={recoverEmail}
                onChange={setRecoverEmail}
                icon={<Mail className="h-4 w-4" />}
                dark={dark}
              />

              <button
                type="submit"
                disabled={loading}
                className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending Link...
                  </>
                ) : (
                  "Send Recovery Link"
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium cursor-pointer ${
                  dark ? "text-[#a4b6d4] hover:text-[#f1d78a]" : "text-[#4c628a] hover:text-[#0f1d38]"
                }`}
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
            </form>
          )}

          {/* EMAIL VERIFICATION SENT VIEW */}
          {mode === "verify" && (
            <div className="space-y-5 text-center animate-vsr-fade">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d4af37]/45 bg-[#112447]/65 text-[#f1d78a]">
                <Mail className="h-7 w-7" />
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${dark ? "text-[#b6c5df]" : "text-[#43597e]"}`}>
                Please check <strong>{verifiedTargetEmail || "your inbox"}</strong> and click the
                verification link to activate your account before signing in.
              </p>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-bold uppercase tracking-[0.18em] cursor-pointer"
              >
                Return to Sign In
              </button>
            </div>
          )}

          {/* TWO-FACTOR AUTHENTICATION (TOTP) CHALLENGE VIEW */}
          {mode === "mfa" && (
            <form onSubmit={handleMfaVerify} className="space-y-4 animate-vsr-fade">
              <FloatingInput
                id="mfa-code"
                label="6-digit authenticator code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={mfaCode}
                onChange={(v) => setMfaCode(v.replace(/\D/g, "").slice(0, 6))}
                icon={<ShieldCheck className="h-4 w-4" />}
                dark={dark}
              />

              <button
                type="submit"
                disabled={loading || mfaCode.length !== 6}
                className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify & Continue"
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium cursor-pointer ${
                  dark ? "text-[#a4b6d4] hover:text-[#f1d78a]" : "text-[#4c628a] hover:text-[#0f1d38]"
                }`}
              >
                Cancel &amp; Back to Sign In
              </button>
            </form>
          )}
        </div>

        {/* Security Assurance Line */}
        <div
          className={`mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] ${
            dark ? "text-[#8399bf]" : "text-[#586d91]"
          }`}
        >
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#d4af37]" /> Protected by Supabase Auth
          </span>
          <span>•</span>
          <span>Optional 2FA</span>
          <span>•</span>
          <span>Auto-expiring sessions</span>
        </div>
      </div>

      {/* Subtle Footer */}
      <footer
        className={`relative z-10 px-4 py-4 text-center text-[11px] ${
          dark ? "text-[#6f84a9]" : "text-[#64789c]"
        }`}
      >
        © {new Date().getFullYear()} {storeName} •{" "}
        <Link href="/privacy-policy" className="hover:underline">
          Privacy Policy
        </Link>{" "}
        •{" "}
        <Link href="/terms-and-conditions" className="hover:underline">
          Terms &amp; Conditions
        </Link>
      </footer>
    </div>
  );
}
