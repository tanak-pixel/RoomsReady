-- Run in the Supabase SQL editor. The app uses its server-side secret key.
create table if not exists public.roomready_outcomes (
  id uuid primary key,
  room text not null,
  issue text not null,
  step text not null,
  status text not null check (status in ('resolved', 'escalated')),
  seconds integer not null check (seconds between 0 and 86400),
  created_at timestamptz not null default now()
);

alter table public.roomready_outcomes enable row level security;
revoke all on public.roomready_outcomes from anon, authenticated;
grant select, insert on public.roomready_outcomes to service_role;

create or replace function public.roomready_summary()
returns table(room text, issue text, step text, status text, count bigint, total_seconds bigint)
language sql
stable
set search_path = ''
as $$
  select o.room, o.issue, o.step, o.status, count(*), sum(o.seconds)
  from public.roomready_outcomes as o
  group by o.room, o.issue, o.step, o.status
$$;

revoke all on function public.roomready_summary() from public, anon, authenticated;
grant execute on function public.roomready_summary() to service_role;
