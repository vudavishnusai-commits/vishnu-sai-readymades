-- Advanced Admin Dashboard additive migration (zero data loss)
-- Run manually in Supabase Dashboard -> SQL Editor.
-- Adds optional columns & admin-only tables without deleting or overwriting existing records.

-- 1. Extend enquiries for status workflow & admin notes
alter table public.enquiries
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists status text not null default 'new',
  add column if not exists admin_notes text not null default '',
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'enquiries_status_check'
  ) then
    alter table public.enquiries
      add constraint enquiries_status_check
      check (status in ('new', 'contacted', 'interested', 'completed', 'closed'));
  end if;
end $$;

create index if not exists idx_enquiries_status on public.enquiries (status);
create index if not exists idx_enquiries_created_at on public.enquiries (created_at desc);

-- 2. Extend products for SKU, subcategory, draft/published/scheduled publishing
alter table public.products
  add column if not exists sku text,
  add column if not exists subcategory text,
  add column if not exists publish_status text not null default 'published',
  add column if not exists publish_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'products_publish_status_check'
  ) then
    alter table public.products
      add constraint products_publish_status_check
      check (publish_status in ('draft', 'published', 'scheduled'));
  end if;
end $$;

-- 3. Extend offers for structured discount types & start/end scheduling
alter table public.offers
  add column if not exists offer_type text not null default 'percentage',
  add column if not exists discount_value numeric,
  add column if not exists start_date date,
  add column if not exists end_date date,
  add column if not exists product_id bigint;

-- 4. Extend store_settings for homepage announcement bar, hero image, and section ordering
alter table public.store_settings
  add column if not exists announcement_text text not null default '',
  add column if not exists announcement_active boolean not null default false,
  add column if not exists hero_image_url text not null default '/images/lookbook-banner.jpg',
  add column if not exists section_visibility jsonb;

-- 5. Inventory adjustment audit log (strictly admin-only via service_role)
create table if not exists public.inventory_adjustments (
  id bigserial primary key,
  product_id bigint references public.products(id) on delete set null,
  product_name text not null,
  previous_stock integer not null,
  new_stock integer not null,
  delta integer not null,
  reason text not null default 'Manual adjustment',
  actor_name text not null default 'Admin',
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_adjustments_created on public.inventory_adjustments (created_at desc);

alter table public.inventory_adjustments enable row level security;
revoke all on public.inventory_adjustments from anon, authenticated;
grant select, insert, update, delete on public.inventory_adjustments to service_role;
grant usage, select on sequence public.inventory_adjustments_id_seq to service_role;

-- 6. Admin notification read-state & persisted alerts (strictly admin-only)
create table if not exists public.admin_notifications (
  id bigserial primary key,
  notif_key text not null unique,
  type text not null default 'system',
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_notifications_created on public.admin_notifications (created_at desc);

alter table public.admin_notifications enable row level security;
revoke all on public.admin_notifications from anon, authenticated;
grant select, insert, update, delete on public.admin_notifications to service_role;
grant usage, select on sequence public.admin_notifications_id_seq to service_role;
