-- Vishnu Sai Readymades — Complete Hardened Supabase PostgreSQL Schema
-- IMPORTANT:
--   The current running Next.js app uses local SQLite (data/store.db) server-side.
--   Use this schema AND supabase/migrations/001_enable_rls_and_least_privilege.sql
--   when migrating to Supabase. Never run DDL without RLS policies enabled.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'manager')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id bigserial primary key,
  slug text unique not null,
  name text not null,
  description text not null default '',
  image_url text not null,
  display_order integer not null default 0,
  is_featured boolean not null default true,
  badge text
);

create table if not exists public.products (
  id bigserial primary key,
  slug text unique not null,
  name text not null,
  category_slug text not null references public.categories(slug) on update cascade,
  price numeric(10, 2) not null check (price > 0),
  original_price numeric(10, 2) check (original_price is null or original_price >= price),
  description text not null default '',
  fabric text not null default '',
  fit text not null default 'Tailored Fit',
  care_info text not null default '',
  sizes jsonb not null default '[]'::jsonb,
  colors jsonb not null default '[]'::jsonb,
  images jsonb not null default '[]'::jsonb,
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  stock_count integer not null default 10 check (stock_count >= 0),
  is_new_arrival boolean not null default false,
  is_trending boolean not null default false,
  is_bestseller boolean not null default false,
  is_featured_offer boolean not null default false,
  model_preset text not null default 'shirt',
  inquiry_count integer not null default 0 check (inquiry_count >= 0),
  wishlist_count integer not null default 0 check (wishlist_count >= 0),
  views_count integer not null default 0 check (views_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key check (id = 1),
  store_name text not null,
  tagline text not null,
  city text not null,
  state text not null,
  country text not null,
  address_line1 text not null,
  address_line2 text not null,
  landmark text not null,
  phone_display text not null,
  phone_raw text not null,
  whatsapp_raw text not null,
  email text not null,
  opening_hours text not null,
  maps_embed_url text not null,
  maps_directions_url text not null,
  instagram_url text not null,
  hero_heading text not null,
  hero_tagline text not null,
  intro_enabled boolean not null default true,
  about_story text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.banners (
  id bigserial primary key,
  title text not null,
  subtitle text not null default '',
  eyebrow text not null default '',
  cta_label text not null default 'Explore',
  cta_href text not null default '/collections',
  image_url text not null,
  is_active boolean not null default true,
  display_order integer not null default 0
);

create table if not exists public.offers (
  id bigserial primary key,
  title text not null,
  code text not null default '',
  description text not null default '',
  discount_label text not null default '',
  valid_until text not null default '',
  is_active boolean not null default true,
  image_url text not null,
  category_slug text
);

create table if not exists public.testimonials (
  id bigserial primary key,
  author text not null,
  location text not null default 'Ongole',
  rating integer not null default 5 check (rating between 1 and 5),
  quote text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  product_id bigint references public.products(id) on delete set null,
  product_name text not null,
  enquiry_type text not null check (enquiry_type in ('whatsapp_product', 'whatsapp_bag', 'whatsapp_wishlist', 'phone_call', 'store_visit')),
  selected_size text,
  selected_color text,
  quantity integer not null default 1 check (quantity between 1 and 99),
  estimated_total numeric(10, 2) not null default 0 check (estimated_total >= 0),
  items_json jsonb,
  customer_note text check (customer_note is null or char_length(customer_note) <= 500),
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_alerts (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  product_id bigint not null references public.products(id) on delete cascade,
  product_name text not null,
  alert_type text not null check (alert_type in ('back_in_stock', 'price_drop')),
  contact_hint text check (contact_hint is null or char_length(contact_hint) <= 120),
  consent_given boolean not null default false check (consent_given = true),
  created_at timestamptz not null default now()
);

create table if not exists public.search_logs (
  id bigserial primary key,
  query text not null check (char_length(query) between 1 and 120),
  results_count integer not null default 0 check (results_count >= 0),
  source text not null default 'search' check (source in ('search', 'smart_search', 'vsr_ai_chat')),
  device_type text not null default 'desktop' check (device_type in ('mobile', 'tablet', 'desktop')),
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id bigserial primary key,
  event_type text not null check (event_type in ('page_view', 'product_view', 'category_view', 'ai_open', 'compare_open')),
  product_id bigint references public.products(id) on delete set null,
  category_slug text,
  device_type text not null default 'desktop' check (device_type in ('mobile', 'tablet', 'desktop')),
  meta_json jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage_logs (
  id bigserial primary key,
  feature text not null,
  provider text not null default 'local-catalog',
  prompt_preview text check (prompt_preview is null or char_length(prompt_preview) <= 140),
  latency_ms integer not null default 0 check (latency_ms >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id bigserial primary key,
  actor_name text not null,
  action text not null,
  details text not null,
  created_at timestamptz not null default now()
);

-- Always apply supabase/migrations/001_enable_rls_and_least_privilege.sql immediately after schema creation.
