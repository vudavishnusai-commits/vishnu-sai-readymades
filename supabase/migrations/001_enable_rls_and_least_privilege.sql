-- ============================================================================
-- Migration 001: Least-Privilege RLS, Ownership Protection, Grants & Storage
-- Target: Supabase PostgreSQL
-- Apply AFTER supabase/schema.sql. Safe to re-run (idempotent).
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Ensure ownership columns exist if upgrading from the initial schema
-- ---------------------------------------------------------------------------
alter table public.enquiries
  add column if not exists user_id uuid references auth.users(id) on delete set null default auth.uid();

-- ---------------------------------------------------------------------------
-- 2. Security helper functions (pinned search_path, minimal EXECUTE grants)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = auth.uid()
      and au.role in ('owner', 'manager')
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- Prevent clients from reassigning ownership (user_id) on UPDATE
create or replace function public.prevent_ownership_change()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'Changing record ownership (user_id) is forbidden.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_ownership_change() from public, anon;

drop trigger if exists trg_enquiries_immutable_owner on public.enquiries;
create trigger trg_enquiries_immutable_owner
  before update on public.enquiries
  for each row execute function public.prevent_ownership_change();

drop trigger if exists trg_wishlist_alerts_immutable_owner on public.wishlist_alerts;
create trigger trg_wishlist_alerts_immutable_owner
  before update on public.wishlist_alerts
  for each row execute function public.prevent_ownership_change();

-- ---------------------------------------------------------------------------
-- 3. Enable & FORCE Row Level Security on EVERY application table
-- ---------------------------------------------------------------------------
alter table public.admin_users       enable row level security;
alter table public.categories        enable row level security;
alter table public.products          enable row level security;
alter table public.store_settings    enable row level security;
alter table public.banners           enable row level security;
alter table public.offers            enable row level security;
alter table public.testimonials      enable row level security;
alter table public.enquiries         enable row level security;
alter table public.wishlist_alerts   enable row level security;
alter table public.search_logs       enable row level security;
alter table public.analytics_events  enable row level security;
alter table public.ai_usage_logs     enable row level security;

alter table public.admin_users       force row level security;
alter table public.categories        force row level security;
alter table public.products          force row level security;
alter table public.store_settings    force row level security;
alter table public.banners           force row level security;
alter table public.offers            force row level security;
alter table public.testimonials      force row level security;
alter table public.enquiries         force row level security;
alter table public.wishlist_alerts   force row level security;
alter table public.search_logs       force row level security;
alter table public.analytics_events  force row level security;
alter table public.ai_usage_logs     force row level security;

-- ---------------------------------------------------------------------------
-- 4. Reset table-level privileges to least privilege (no default PUBLIC writes)
-- ---------------------------------------------------------------------------
revoke all on table
  public.admin_users,
  public.categories,
  public.products,
  public.store_settings,
  public.banners,
  public.offers,
  public.testimonials,
  public.enquiries,
  public.wishlist_alerts,
  public.search_logs,
  public.analytics_events,
  public.ai_usage_logs
from public, anon, authenticated;

-- Public catalogue read grants
grant select on table public.categories, public.products, public.store_settings,
  public.banners, public.offers, public.testimonials to anon, authenticated;

-- Admin-capable authenticated write grants (further enforced by RLS policies!)
grant insert, update, delete on table public.categories, public.products,
  public.store_settings, public.banners, public.offers, public.testimonials to authenticated;

-- Enquiries: anon & authenticated may INSERT; authenticated & admin may SELECT; admin may UPDATE/DELETE
grant insert on table public.enquiries to anon, authenticated;
grant select, update, delete on table public.enquiries to authenticated;

-- Wishlist alerts: authenticated users only (bound to auth.uid())
grant select, insert, update, delete on table public.wishlist_alerts to authenticated;

-- Admin self-membership read only (managed exclusively via service_role/SQL console)
grant select on table public.admin_users to authenticated;

-- Telemetry inserts only; reads/deletes strictly admin
grant insert on table public.search_logs, public.analytics_events to anon, authenticated;
grant select, delete on table public.search_logs, public.analytics_events to authenticated;

-- AI usage logs: admin read only (server/service_role writes)
grant select on table public.ai_usage_logs to authenticated;

-- Sequence usage for allowed inserts
grant usage, select on sequence public.enquiries_id_seq to anon, authenticated;
grant usage, select on sequence public.wishlist_alerts_id_seq to authenticated;
grant usage, select on sequence public.search_logs_id_seq to anon, authenticated;
grant usage, select on sequence public.analytics_events_id_seq to anon, authenticated;
grant usage, select on sequence public.categories_id_seq,
  public.products_id_seq, public.banners_id_seq, public.offers_id_seq,
  public.testimonials_id_seq to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Per-table RLS Policies (SELECT / INSERT / UPDATE / DELETE separated)
-- ---------------------------------------------------------------------------

-- admin_users: users may only check their own row; nobody escalates via client API
drop policy if exists admin_users_self_select on public.admin_users;
create policy admin_users_self_select on public.admin_users
  for select to authenticated
  using (user_id = auth.uid());

-- categories: public read, admin write
drop policy if exists categories_public_read on public.categories;
drop policy if exists categories_admin_insert on public.categories;
drop policy if exists categories_admin_update on public.categories;
drop policy if exists categories_admin_delete on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated using (true);
create policy categories_admin_insert on public.categories
  for insert to authenticated with check (public.is_admin());
create policy categories_admin_update on public.categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy categories_admin_delete on public.categories
  for delete to authenticated using (public.is_admin());

-- products: public read, admin write
drop policy if exists products_public_read on public.products;
drop policy if exists products_admin_insert on public.products;
drop policy if exists products_admin_update on public.products;
drop policy if exists products_admin_delete on public.products;
create policy products_public_read on public.products
  for select to anon, authenticated using (true);
create policy products_admin_insert on public.products
  for insert to authenticated with check (public.is_admin());
create policy products_admin_update on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy products_admin_delete on public.products
  for delete to authenticated using (public.is_admin());

-- store_settings: public read, admin update/insert only
drop policy if exists store_settings_public_read on public.store_settings;
drop policy if exists store_settings_admin_insert on public.store_settings;
drop policy if exists store_settings_admin_update on public.store_settings;
create policy store_settings_public_read on public.store_settings
  for select to anon, authenticated using (true);
create policy store_settings_admin_insert on public.store_settings
  for insert to authenticated with check (public.is_admin() and id = 1);
create policy store_settings_admin_update on public.store_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin() and id = 1);

-- banners: anon/non-admin see active only; admin manages all
drop policy if exists banners_public_active_read on public.banners;
drop policy if exists banners_admin_insert on public.banners;
drop policy if exists banners_admin_update on public.banners;
drop policy if exists banners_admin_delete on public.banners;
create policy banners_public_active_read on public.banners
  for select to anon, authenticated using (is_active = true or public.is_admin());
create policy banners_admin_insert on public.banners
  for insert to authenticated with check (public.is_admin());
create policy banners_admin_update on public.banners
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy banners_admin_delete on public.banners
  for delete to authenticated using (public.is_admin());

-- offers: anon/non-admin see active only; admin manages all
drop policy if exists offers_public_active_read on public.offers;
drop policy if exists offers_admin_insert on public.offers;
drop policy if exists offers_admin_update on public.offers;
drop policy if exists offers_admin_delete on public.offers;
create policy offers_public_active_read on public.offers
  for select to anon, authenticated using (is_active = true or public.is_admin());
create policy offers_admin_insert on public.offers
  for insert to authenticated with check (public.is_admin());
create policy offers_admin_update on public.offers
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy offers_admin_delete on public.offers
  for delete to authenticated using (public.is_admin());

-- testimonials: anon/non-admin see active only; admin manages all
drop policy if exists testimonials_public_active_read on public.testimonials;
drop policy if exists testimonials_admin_insert on public.testimonials;
drop policy if exists testimonials_admin_update on public.testimonials;
drop policy if exists testimonials_admin_delete on public.testimonials;
create policy testimonials_public_active_read on public.testimonials
  for select to anon, authenticated using (is_active = true or public.is_admin());
create policy testimonials_admin_insert on public.testimonials
  for insert to authenticated with check (public.is_admin());
create policy testimonials_admin_update on public.testimonials
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy testimonials_admin_delete on public.testimonials
  for delete to authenticated using (public.is_admin());

-- enquiries: private customer data!
--   - anon INSERT allowed only with user_id IS NULL (cannot impersonate any user)
--   - authenticated INSERT allowed only with user_id = auth.uid()
--   - SELECT restricted strictly to owner or admin
--   - UPDATE / DELETE restricted strictly to admin
drop policy if exists enquiries_anon_insert on public.enquiries;
drop policy if exists enquiries_auth_insert on public.enquiries;
drop policy if exists enquiries_owner_or_admin_select on public.enquiries;
drop policy if exists enquiries_admin_update on public.enquiries;
drop policy if exists enquiries_admin_delete on public.enquiries;
create policy enquiries_anon_insert on public.enquiries
  for insert to anon
  with check (user_id is null);
create policy enquiries_auth_insert on public.enquiries
  for insert to authenticated
  with check (user_id = auth.uid());
create policy enquiries_owner_or_admin_select on public.enquiries
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy enquiries_admin_update on public.enquiries
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy enquiries_admin_delete on public.enquiries
  for delete to authenticated
  using (public.is_admin());

-- wishlist_alerts: strictly owner-scoped (auth.uid()) or admin, consent required
drop policy if exists wishlist_alerts_owner_select on public.wishlist_alerts;
drop policy if exists wishlist_alerts_owner_insert on public.wishlist_alerts;
drop policy if exists wishlist_alerts_owner_update on public.wishlist_alerts;
drop policy if exists wishlist_alerts_owner_delete on public.wishlist_alerts;
create policy wishlist_alerts_owner_select on public.wishlist_alerts
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy wishlist_alerts_owner_insert on public.wishlist_alerts
  for insert to authenticated
  with check (user_id = auth.uid() and consent_given = true);
create policy wishlist_alerts_owner_update on public.wishlist_alerts
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check ((user_id = auth.uid() or public.is_admin()) and consent_given = true);
create policy wishlist_alerts_owner_delete on public.wishlist_alerts
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- search_logs & analytics_events: append-only telemetry; admin-only reads/deletes
drop policy if exists search_logs_insert on public.search_logs;
drop policy if exists search_logs_admin_select on public.search_logs;
drop policy if exists search_logs_admin_delete on public.search_logs;
create policy search_logs_insert on public.search_logs
  for insert to anon, authenticated with check (char_length(query) between 1 and 120);
create policy search_logs_admin_select on public.search_logs
  for select to authenticated using (public.is_admin());
create policy search_logs_admin_delete on public.search_logs
  for delete to authenticated using (public.is_admin());

drop policy if exists analytics_events_insert on public.analytics_events;
drop policy if exists analytics_events_admin_select on public.analytics_events;
drop policy if exists analytics_events_admin_delete on public.analytics_events;
create policy analytics_events_insert on public.analytics_events
  for insert to anon, authenticated with check (true);
create policy analytics_events_admin_select on public.analytics_events
  for select to authenticated using (public.is_admin());
create policy analytics_events_admin_delete on public.analytics_events
  for delete to authenticated using (public.is_admin());

-- ai_usage_logs: admin read only (writes performed via service_role on backend)
drop policy if exists ai_usage_logs_admin_select on public.ai_usage_logs;
create policy ai_usage_logs_admin_select on public.ai_usage_logs
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Safe SECURITY INVOKER public storefront view
-- ---------------------------------------------------------------------------
create or replace view public.public_store_profile
with (security_invoker = true) as
select
  store_name,
  tagline,
  city,
  state,
  country,
  address_line1,
  address_line2,
  landmark,
  phone_display,
  opening_hours,
  maps_embed_url,
  maps_directions_url,
  instagram_url,
  hero_heading,
  hero_tagline,
  intro_enabled,
  about_story
from public.store_settings
where id = 1;

revoke all on table public.public_store_profile from public;
grant select on table public.public_store_profile to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. Supabase Storage policies (public product imagery only; admin-only writes)
--    Customer photos for Visual Search / Virtual Try-On MUST NOT be stored here.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

drop policy if exists product_images_public_read on storage.objects;
drop policy if exists product_images_admin_insert on storage.objects;
drop policy if exists product_images_admin_update on storage.objects;
drop policy if exists product_images_admin_delete on storage.objects;

create policy product_images_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'product-images');

create policy product_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

create policy product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

create policy product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

commit;
