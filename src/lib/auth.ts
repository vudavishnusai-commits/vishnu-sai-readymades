import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import type { AdminUser } from "./types";
import { getLocalAuthDb } from "./local-auth-db";

export const SESSION_COOKIE_NAME = "vsr_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

declare global {
  var __vsrSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }

  if (global.__vsrSessionSecret) {
    return global.__vsrSessionSecret;
  }

  // Generate & persist a random per-install CSPRNG secret outside source control.
  // Never use a hardcoded secret literal in code.
  const secretDir = path.join(process.cwd(), "data");
  const secretFile = path.join(secretDir, ".session_secret");
  try {
    fs.mkdirSync(secretDir, { recursive: true });
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, "utf8").trim();
      if (existing.length >= 64) {
        global.__vsrSessionSecret = existing;
        return existing;
      }
    }
    const generated = crypto.randomBytes(48).toString("hex");
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    global.__vsrSessionSecret = generated;
    return generated;
  } catch {
    const ephemeral = crypto.randomBytes(48).toString("hex");
    global.__vsrSessionSecret = ephemeral;
    return ephemeral;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function hashToken(rawToken: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("hex");
}

export function createSession(adminId: number): { token: string; expiresAt: string } {
  const db = getLocalAuthDb();
  if (!db) throw new Error("Local auth store unavailable.");
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now.toISOString());

  db.prepare(
    "INSERT INTO sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(tokenHash, adminId, expiresAt, now.toISOString());

  return { token: rawToken, expiresAt };
}

export function deleteSession(rawToken: string | undefined): void {
  if (!rawToken) return;
  const db = getLocalAuthDb();
  if (!db) return;
  const tokenHash = hashToken(rawToken);
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;
  return getAdminByToken(rawToken);
}

export function getAdminByToken(rawToken: string): AdminUser | null {
  try {
    const db = getLocalAuthDb();
    if (!db) return null;
    const tokenHash = hashToken(rawToken);
    const now = new Date().toISOString();
    const row = db
      .prepare(
        `SELECT a.id, a.email, a.name, a.role, s.expires_at
         FROM sessions s
         INNER JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
      )
      .get(tokenHash, now) as (AdminUser & { expires_at: string }) | undefined;
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
    };
  } catch {
    return null;
  }
}
