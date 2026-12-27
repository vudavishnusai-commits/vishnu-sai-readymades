-- Website legal policies, configurable compliance settings, and registration acceptance log
-- Run manually in Supabase SQL Editor. Does NOT modify or delete any existing tables or records.

-- 1. Website Policies table
create table if not exists public.website_policies (
  id bigserial primary key,
  slug text not null unique,
  title text not null,
  short_description text not null default '',
  content text not null,
  version text not null default '1.0',
  status text not null default 'draft' check (status in ('draft', 'published')),
  effective_date date,
  requires_owner_review boolean not null default true,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_website_policies_slug on public.website_policies (slug);
create index if not exists idx_website_policies_status on public.website_policies (status);

alter table public.website_policies enable row level security;

drop policy if exists "website_policies_public_read_published" on public.website_policies;
create policy "website_policies_public_read_published"
  on public.website_policies
  for select
  to anon, authenticated
  using (status = 'published');

-- Write access is restricted strictly to server-side service_role (verified owner-only API).
revoke insert, update, delete on public.website_policies from anon, authenticated;
grant select on public.website_policies to anon, authenticated;
grant select, insert, update, delete on public.website_policies to service_role;
grant usage, select on sequence public.website_policies_id_seq to service_role;

-- 2. Single-row Policy & Grievance Officer Settings table
create table if not exists public.policy_settings (
  id integer primary key default 1 check (id = 1),
  legal_business_name text not null default 'Vishnu Sai Readymades',
  gst_number text not null default '',
  jurisdiction_city text not null default 'Ongole, Andhra Pradesh, India',
  return_window_days integer check (return_window_days is null or (return_window_days >= 0 and return_window_days <= 365)),
  exchange_window_days integer check (exchange_window_days is null or (exchange_window_days >= 0 and exchange_window_days <= 365)),
  refund_processing_days text not null default '',
  grievance_officer_name text not null default '',
  grievance_officer_designation text not null default '',
  grievance_officer_email text not null default '',
  grievance_officer_phone text not null default '',
  grievance_ack_hours integer not null default 48 check (grievance_ack_hours >= 1 and grievance_ack_hours <= 720),
  grievance_resolution_days integer not null default 30 check (grievance_resolution_days >= 1 and grievance_resolution_days <= 180),
  updated_at timestamptz not null default now()
);

insert into public.policy_settings (id) values (1) on conflict (id) do nothing;

alter table public.policy_settings enable row level security;

drop policy if exists "policy_settings_public_read" on public.policy_settings;
create policy "policy_settings_public_read"
  on public.policy_settings
  for select
  to anon, authenticated
  using (true);

revoke insert, update, delete on public.policy_settings from anon, authenticated;
grant select on public.policy_settings to anon, authenticated;
grant select, insert, update, delete on public.policy_settings to service_role;

-- 3. Registration policy acceptance audit log
create table if not exists public.policy_acceptances (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete cascade,
  email text,
  terms_version text not null default '1.0',
  privacy_version text not null default '1.0',
  source text not null default 'registration',
  accepted_at timestamptz not null default now()
);

create index if not exists idx_policy_acceptances_user_id on public.policy_acceptances (user_id);

alter table public.policy_acceptances enable row level security;

drop policy if exists "policy_acceptances_select_own" on public.policy_acceptances;
create policy "policy_acceptances_select_own"
  on public.policy_acceptances
  for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.policy_acceptances from anon;
revoke insert, update, delete on public.policy_acceptances from authenticated;
grant select on public.policy_acceptances to authenticated;
grant select, insert, update, delete on public.policy_acceptances to service_role;
grant usage, select on sequence public.policy_acceptances_id_seq to service_role;
