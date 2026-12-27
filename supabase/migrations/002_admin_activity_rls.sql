-- Least-privilege RLS policy for public.admin_activity_logs
alter table public.admin_activity_logs enable row level security;
alter table public.admin_activity_logs force row level security;
revoke all on public.admin_activity_logs from anon, authenticated;

drop policy if exists admin_activity_admin_only on public.admin_activity_logs;
create policy admin_activity_admin_only
  on public.admin_activity_logs
  for all
  using (public.is_admin())
  with check (public.is_admin());
