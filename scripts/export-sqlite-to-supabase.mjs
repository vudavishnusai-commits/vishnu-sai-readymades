/**
 * Safe one-way export helper: reads public catalogue tables from local SQLite
 * (data/store.db) and writes INSERT statements to supabase/seed_from_sqlite.sql
 * matching supabase/schema.sql column-for-column.
 *
 * SECURITY: Does NOT export admin_users, password hashes, or admin_sessions.
 * Usage: node scripts/export-sqlite-to-supabase.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), "data", "store.db");
const outPath = path.resolve(process.cwd(), "supabase", "seed_from_sqlite.sql");

if (!fs.existsSync(dbPath)) {
  console.error("Local SQLite database not found at:", dbPath);
  process.exit(1);
}

const db = new DatabaseSync(dbPath, { readOnly: true });

const sqlLit = (v) => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return `'${String(v).replace(/'/g, "''")}'`;
};

const jsonLit = (v) => `${sqlLit(typeof v === "string" ? v : JSON.stringify(v))}::jsonb`;

const lines = [
  "-- Auto-generated catalogue export from local SQLite (data/store.db)",
  "-- Matches supabase/schema.sql column-for-column.",
  "-- Excludes admin_users, password hashes, and active sessions for security.",
  "-- Run AFTER supabase/schema.sql and supabase/migrations/001_enable_rls_and_least_privilege.sql",
  "",
  "BEGIN;",
  "",
];

const categories = db.prepare("SELECT * FROM categories ORDER BY display_order, id").all();
for (const c of categories) {
  lines.push(
    `INSERT INTO public.categories (slug, name, description, image_url, display_order, is_featured, badge) VALUES (${sqlLit(c.slug)}, ${sqlLit(c.name)}, ${sqlLit(c.description)}, ${sqlLit(c.image_url)}, ${sqlLit(c.display_order)}, ${sqlLit(Boolean(c.is_featured))}, ${sqlLit(c.badge)}) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, image_url = EXCLUDED.image_url, display_order = EXCLUDED.display_order, is_featured = EXCLUDED.is_featured, badge = EXCLUDED.badge;`
  );
}
lines.push("");

const products = db.prepare("SELECT * FROM products ORDER BY id").all();
for (const p of products) {
  lines.push(
    `INSERT INTO public.products (slug, name, category_slug, price, original_price, description, fabric, fit, care_info, sizes, colors, images, stock_status, stock_count, is_new_arrival, is_trending, is_bestseller, is_featured_offer, model_preset, inquiry_count, wishlist_count, views_count) VALUES (${sqlLit(p.slug)}, ${sqlLit(p.name)}, ${sqlLit(p.category_slug)}, ${sqlLit(p.price)}, ${sqlLit(p.original_price)}, ${sqlLit(p.description)}, ${sqlLit(p.fabric)}, ${sqlLit(p.fit)}, ${sqlLit(p.care_info)}, ${jsonLit(p.sizes)}, ${jsonLit(p.colors)}, ${jsonLit(p.images)}, ${sqlLit(p.stock_status)}, ${sqlLit(p.stock_count)}, ${sqlLit(Boolean(p.is_new_arrival))}, ${sqlLit(Boolean(p.is_trending))}, ${sqlLit(Boolean(p.is_bestseller))}, ${sqlLit(Boolean(p.is_featured_offer))}, ${sqlLit(p.model_preset)}, ${sqlLit(p.inquiry_count || 0)}, ${sqlLit(p.wishlist_count || 0)}, ${sqlLit(p.views_count || 0)}) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price, original_price = EXCLUDED.original_price, description = EXCLUDED.description, fabric = EXCLUDED.fabric, fit = EXCLUDED.fit, care_info = EXCLUDED.care_info, sizes = EXCLUDED.sizes, colors = EXCLUDED.colors, images = EXCLUDED.images, stock_status = EXCLUDED.stock_status, stock_count = EXCLUDED.stock_count, is_new_arrival = EXCLUDED.is_new_arrival, is_trending = EXCLUDED.is_trending, is_bestseller = EXCLUDED.is_bestseller, is_featured_offer = EXCLUDED.is_featured_offer, model_preset = EXCLUDED.model_preset;`
  );
}
lines.push("");

const banners = db.prepare("SELECT * FROM banners ORDER BY display_order, id").all();
for (const b of banners) {
  lines.push(
    `INSERT INTO public.banners (title, subtitle, eyebrow, cta_label, cta_href, image_url, is_active, display_order) VALUES (${sqlLit(b.title)}, ${sqlLit(b.subtitle)}, ${sqlLit(b.eyebrow)}, ${sqlLit(b.cta_label)}, ${sqlLit(b.cta_href)}, ${sqlLit(b.image_url)}, ${sqlLit(Boolean(b.is_active))}, ${sqlLit(b.display_order)});`
  );
}
lines.push("");

const offers = db.prepare("SELECT * FROM offers ORDER BY id").all();
for (const o of offers) {
  lines.push(
    `INSERT INTO public.offers (title, code, description, discount_label, valid_until, is_active, image_url, category_slug) VALUES (${sqlLit(o.title)}, ${sqlLit(o.code)}, ${sqlLit(o.description)}, ${sqlLit(o.discount_label)}, ${sqlLit(o.valid_until)}, ${sqlLit(Boolean(o.is_active))}, ${sqlLit(o.image_url)}, ${sqlLit(o.category_slug)});`
  );
}
lines.push("");

const testimonials = db.prepare("SELECT * FROM testimonials ORDER BY id").all();
for (const t of testimonials) {
  lines.push(
    `INSERT INTO public.testimonials (author, location, rating, quote, is_active) VALUES (${sqlLit(t.author)}, ${sqlLit(t.location)}, ${sqlLit(t.rating)}, ${sqlLit(t.quote)}, ${sqlLit(Boolean(t.is_active))});`
  );
}
lines.push("");

const settings = db.prepare("SELECT * FROM store_settings WHERE id = 1").get();
if (settings) {
  lines.push(
    `INSERT INTO public.store_settings (id, store_name, tagline, city, state, country, address_line1, address_line2, landmark, phone_display, phone_raw, whatsapp_raw, email, opening_hours, maps_embed_url, maps_directions_url, instagram_url, hero_heading, hero_tagline, intro_enabled, about_story) VALUES (1, ${sqlLit(settings.store_name)}, ${sqlLit(settings.tagline)}, ${sqlLit(settings.city)}, ${sqlLit(settings.state)}, ${sqlLit(settings.country)}, ${sqlLit(settings.address_line1)}, ${sqlLit(settings.address_line2)}, ${sqlLit(settings.landmark)}, ${sqlLit(settings.phone_display)}, ${sqlLit(settings.phone_raw)}, ${sqlLit(settings.whatsapp_raw)}, ${sqlLit(settings.email)}, ${sqlLit(settings.opening_hours)}, ${sqlLit(settings.maps_embed_url)}, ${sqlLit(settings.maps_directions_url)}, ${sqlLit(settings.instagram_url)}, ${sqlLit(settings.hero_heading)}, ${sqlLit(settings.hero_tagline)}, ${sqlLit(Boolean(settings.intro_enabled))}, ${sqlLit(settings.about_story)}) ON CONFLICT (id) DO NOTHING;`
  );
}

lines.push("", "COMMIT;", "");
fs.writeFileSync(outPath, lines.join("\n"), "utf8");
db.close();

console.log(
  `Exported ${categories.length} categories, ${products.length} products, ${banners.length} banners, ${offers.length} offers, ${testimonials.length} testimonials, and store settings to ${outPath}`
);
