-- Security hardening (December 2026). Safe to run more than once.
-- Run AFTER the matching code is live (the app stops reading subscriptions with select *).

-- 1. Rate limits shared by every server instance (in-memory limits reset whenever Vercel starts a new instance).
create table if not exists public.rate_hits (
  key text primary key,
  n int not null default 0,
  reset_at timestamptz not null
);
alter table public.rate_hits enable row level security; -- server only, no policies
revoke all on public.rate_hits from anon, authenticated;

create or replace function public.rate_hit(p_key text, p_max int, p_window_s int) returns boolean
language plpgsql security definer set search_path = public as $$
declare cnt int;
begin
  insert into public.rate_hits as h (key, n, reset_at) values (p_key, 1, now() + make_interval(secs => p_window_s))
  on conflict (key) do update set
    n = case when h.reset_at < now() then 1 else h.n + 1 end,
    reset_at = case when h.reset_at < now() then now() + make_interval(secs => p_window_s) else h.reset_at end
  returning n into cnt;
  return cnt <= p_max;
end $$;
revoke execute on function public.rate_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_hit(text, int, int) to service_role;

-- 2. Saved-card tokens and raw provider data stay on the server. Customers can still read their own plan details.
revoke select on public.subscriptions from anon, authenticated;
grant select (id, user_id, provider, plan, status, current_period_end, updated_at, term, renew_amount, auto_renew) on public.subscriptions to authenticated;

-- 3. The media bucket only accepts the file types the app offers (no HTML or scripts).
update storage.buckets set allowed_mime_types = array[
  'image/*', 'video/*', 'audio/*',
  'application/pdf', 'application/zip', 'application/x-zip-compressed', 'application/octet-stream',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/rtf', 'text/rtf', 'text/plain', 'text/csv', 'text/markdown'
] where id = 'media';
