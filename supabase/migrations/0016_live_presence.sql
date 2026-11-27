-- Live visitors on the EWD app. One row per open tab, refreshed by a heartbeat; rows older than a minute don't count.
-- Holds no personal data: a random per-tab id and the page path. RLS is on with no policies, so only the server (service role) can read or write it.
create table if not exists public.live_presence (
  visitor text primary key,
  path text not null default '/',
  seen_at timestamptz not null default now()
);
create index if not exists live_presence_seen_idx on public.live_presence (seen_at desc);
alter table public.live_presence enable row level security;
