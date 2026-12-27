/**
 * Optional local-only SQLite store for pre-authorized local `admins` / `sessions`
 * auth fallback when developing without signing into Supabase Auth `admin_users`.
 * NEVER used for catalogue, products, categories, banners, offers, settings,
 * enquiries, analytics, or agent tables — all 17 live tables use Supabase PostgreSQL.
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

declare global {
  var __vsrLocalAuthDb: DatabaseSync | undefined;
}

export function getLocalAuthDb(): DatabaseSync | null {
  if (process.env.VERCEL === "1") return null;
  if (global.__vsrLocalAuthDb) return global.__vsrLocalAuthDb;
  try {
    const dbPath = path.join(process.cwd(), "data", "store.db");
    if (!fs.existsSync(dbPath)) return null;
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA busy_timeout = 3000;");
    global.__vsrLocalAuthDb = db;
    return db;
  } catch {
    return null;
  }
}
