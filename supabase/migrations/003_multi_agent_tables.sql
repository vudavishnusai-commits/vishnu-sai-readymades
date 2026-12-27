-- Multi-Agent System tables + least-privilege RLS policies for Supabase PostgreSQL
create table if not exists public.agent_configs (
  agent_id text primary key,
  enabled boolean not null default true,
  status text not null default 'idle' check (status in ('idle', 'running', 'error')),
  last_run_at timestamptz,
  last_duration_ms integer not null default 0 check (last_duration_ms >= 0),
  completed_count integer not null default 0 check (completed_count >= 0),
  failed_count integer not null default 0 check (failed_count >= 0),
  estimated_api_calls integer not null default 0 check (estimated_api_calls >= 0),
  last_summary text
);

create table if not exists public.agent_runs (
  id bigserial primary key,
  agent_id text not null references public.agent_configs(agent_id) on delete cascade,
  trigger_source text not null default 'manual',
  status text not null check (status in ('completed', 'failed')),
  duration_ms integer not null default 0 check (duration_ms >= 0),
  summary text not null,
  report_json jsonb,
  api_calls integer not null default 0 check (api_calls >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.agent_approvals (
  id bigserial primary key,
  agent_id text not null references public.agent_configs(agent_id) on delete cascade,
  action_type text not null,
  target_table text,
  target_id bigint,
  title text not null,
  reason text not null,
  current_value text,
  proposed_value text,
  payload_json jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.app_error_logs (
  id bigserial primary key,
  source text not null,
  route text,
  message text not null check (char_length(message) <= 240),
  occurrences integer not null default 1 check (occurrences >= 1),
  last_seen_at timestamptz not null default now(),
  resolved boolean not null default false
);

-- Admin-only RLS enforcement across all agent tables
do $$
declare
  t text;
begin
  foreach t in array array['agent_configs', 'agent_runs', 'agent_approvals', 'app_error_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists %I_admin_only on public.%I', t, t);
    execute format(
      'create policy %I_admin_only on public.%I for all using (public.is_admin()) with check (public.is_admin())',
      t, t
    );
  end loop;
end $$;
