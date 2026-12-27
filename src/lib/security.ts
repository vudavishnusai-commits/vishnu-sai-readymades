import type { NextRequest } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
let dailyExternalCalls = { day: "", count: 0 };

function pruneIfNeeded(): void {
  if (buckets.size < 1000) return;
  const now = Date.now();
  for (const [k, b] of buckets.entries()) {
    if (b.resetAt < now) buckets.delete(k);
  }
}

export function getClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "local";
}

export function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  pruneIfNeeded();
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Checks whether a rate-limit bucket is currently exhausted WITHOUT incrementing it.
 * Useful for login lockouts so successful sign-ins do not lock out legitimate users.
 */
export function peekRateLimit(
  key: string,
  maxRequests: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

/**
 * Global daily cap for paid external AI provider calls (e.g., Gemini API).
 * Override via AI_DAILY_BUDGET_CALLS env var.
 */
export function reserveExternalAiCall(): boolean {
  const maxDaily = Math.max(
    0,
    Number.parseInt(process.env.AI_DAILY_BUDGET_CALLS || "200", 10) || 200
  );
  const today = new Date().toISOString().slice(0, 10);
  if (dailyExternalCalls.day !== today) {
    dailyExternalCalls = { day: today, count: 0 };
  }
  if (dailyExternalCalls.count >= maxDaily) return false;
  dailyExternalCalls.count += 1;
  return true;
}

export function getExternalAiUsageToday(): { used: number; limit: number } {
  const limit = Math.max(
    0,
    Number.parseInt(process.env.AI_DAILY_BUDGET_CALLS || "200", 10) || 200
  );
  const today = new Date().toISOString().slice(0, 10);
  return {
    used: dailyExternalCalls.day === today ? dailyExternalCalls.count : 0,
    limit,
  };
}

/**
 * Validates image file magic bytes so attackers cannot disguise HTML/SVG/scripts as images.
 */
export function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mimeType === "image/avif") {
    return buf.subarray(4, 8).toString("ascii") === "ftyp";
  }
  return false;
}

/**
 * Allows only empty strings, relative site paths, or strict https:// URLs.
 * Blocks javascript:, data:, vbscript:, etc.
 */
export function isSafeUrlOrEmpty(val: string | undefined): boolean {
  if (!val || val.trim() === "") return true;
  const trimmed = val.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeImageSrc(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (
    (trimmed.startsWith("/images/") || trimmed.startsWith("/uploads/")) &&
    !trimmed.includes("..")
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
