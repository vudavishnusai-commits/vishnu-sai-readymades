/**
 * Server-only Supabase REST & Storage helper (zero extra client bundle dependencies).
 *
 * IMPORTANT:
 * - Never import this file from any `"use client"` component.
 * - Requires `NEXT_PUBLIC_SUPABASE_URL` and server-only `SUPABASE_SERVICE_ROLE_KEY`.
 */

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function getServerConfig() {
  if (typeof window !== "undefined") {
    throw new Error("supabase-admin.ts must never be imported in browser code.");
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return { url, serviceRoleKey };
}

export async function supabaseRest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const { url, serviceRoleKey } = getServerConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", serviceRoleKey);
  headers.set("Authorization", `Bearer ${serviceRoleKey}`);
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof Buffer)) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${url}/rest/v1/${path.replace(/^\/+/, "")}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase REST ${res.status}: ${errText.slice(0, 260)}`);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export async function supabaseInsertOne<T>(
  table: string,
  row: Record<string, unknown>
): Promise<T> {
  const rows = await supabaseRest<T[]>(table, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(row),
  });
  return rows[0];
}

export async function supabaseUpdate<T>(
  tableAndFilter: string,
  patch: Record<string, unknown>
): Promise<T[]> {
  return supabaseRest<T[]>(tableAndFilter, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch),
  });
}

export async function supabaseDelete<T = { id: number }>(
  tableAndFilter: string
): Promise<T[]> {
  return supabaseRest<T[]>(tableAndFilter, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
}

export async function supabaseCount(tableAndFilter: string): Promise<number> {
  const { url, serviceRoleKey } = getServerConfig();
  const sep = tableAndFilter.includes("?") ? "&" : "?";
  const res = await fetch(
    `${url}/rest/v1/${tableAndFilter.replace(/^\/+/, "")}${sep}select=id`,
    {
      method: "HEAD",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        Prefer: "count=exact",
      },
      cache: "no-store",
    }
  );
  if (!res.ok) return 0;
  const range = res.headers.get("content-range") || "";
  const total = Number(range.split("/")[1]);
  return Number.isFinite(total) ? total : 0;
}

export async function uploadToSupabaseStorage(params: {
  bucket?: string;
  objectPath: string;
  bytes: Buffer;
  contentType: string;
}): Promise<string> {
  const { url, serviceRoleKey } = getServerConfig();
  const bucket = params.bucket || "product-images";
  const cleanPath = params.objectPath.replace(/^\/+/, "");

  const res = await fetch(`${url}/storage/v1/object/${bucket}/${cleanPath}`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": params.contentType,
      "x-upsert": "false",
    },
    body: new Uint8Array(params.bytes),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText.slice(0, 240)}`);
  }

  return `${url}/storage/v1/object/public/${bucket}/${cleanPath}`;
}
