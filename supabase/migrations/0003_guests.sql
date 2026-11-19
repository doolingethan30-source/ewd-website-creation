-- ============================================================================
-- EWD — build first, sign up later. Guests are Supabase *anonymous users*:
-- real auth sessions with full RLS isolation, tighter limits, and automatic
-- cleanup after 30 days of inactivity (see /api/cron).
-- Enable: Supabase Dashboard → Authentication → Sign In / Providers → "Allow anonymous sign-ins"
-- (and turn on CAPTCHA / rate limits for anonymous sign-ins).
-- ============================================================================

alter table public.profiles alter column email drop not null;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

-- Guest limits (mirrors GUEST_LIMITS in src/core/plans.ts)
insert into public.plan_limits values ('guest', 1, 6, 25, 0, 25) on conflict (plan) do update set sites = 1, pages_per_site = 6, ai_credits = 25, custom_domains = 0, storage_mb = 25;
alter table public.plan_limits add column if not exists published_sites int not null default 1;
update public.plan_limits set published_sites = case plan when 'guest' then 0 when 'free' then 1 when 'starter' then 3 when 'pro' then 10 else 50 end;
update public.plan_limits set pages_per_site = 6, ai_credits = 40, storage_mb = 250 where plan = 'free';

create or replace function public.is_guest(p_user uuid) returns boolean language sql stable security definer set search_path = public, auth as $$
  select coalesce((select is_anonymous from auth.users where id = p_user), false);
$$;

create or replace function public.effective_plan(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select case when public.is_guest(p_user) then 'guest' else (select plan from public.profiles where id = p_user) end;
$$;

create or replace function public.enforce_site_limits() returns trigger language plpgsql security definer set search_path = public as $$
declare lim record; n int;
begin
  select * into lim from public.plan_limits where plan = public.effective_plan(new.owner_id);
  if tg_op = 'INSERT' then
    select count(*) into n from public.sites where owner_id = new.owner_id;
    if n >= lim.sites then raise exception 'Site limit reached: your plan allows % site(s).', lim.sites; end if;
  end if;
  if jsonb_array_length(new.document->'pages') > lim.pages_per_site then
    raise exception 'Page limit reached: your plan allows % pages per site.', lim.pages_per_site;
  end if;
  if tg_op = 'UPDATE' and auth.role() <> 'service_role' then
    new.status := old.status; new.published_at := old.published_at;
  end if;
  return new;
end $$;

create or replace function public.charge_ai_credits(p_user uuid, p_cost int, p_action text, p_model text) returns int language plpgsql security definer set search_path = public as $$
declare prof record; lim int;
begin
  select * into prof from public.profiles where id = p_user for update;
  select ai_credits into lim from public.plan_limits where plan = public.effective_plan(p_user);
  if prof.ai_credits_period_start < now() - interval '30 days' then
    update public.profiles set ai_credits_used = 0, ai_credits_period_start = now() where id = p_user;
    prof.ai_credits_used := 0;
  end if;
  if prof.ai_credits_used + p_cost > lim then
    raise exception 'AI credit limit reached (% per month). %', lim, case when public.is_guest(p_user) then 'Create a free account for more.' else 'Upgrade your plan for more.' end;
  end if;
  update public.profiles set ai_credits_used = ai_credits_used + p_cost where id = p_user;
  insert into public.ai_usage (user_id, action, credits, model) values (p_user, p_action, p_cost, p_model);
  return lim - prof.ai_credits_used - p_cost;
end $$;
revoke execute on function public.charge_ai_credits(uuid, int, text, text) from anon, authenticated;

-- Guests may not upload more than their storage allowance
create or replace function public.enforce_media_quota() returns trigger language plpgsql security definer set search_path = public as $$
declare used bigint; cap int;
begin
  select coalesce(sum(size), 0) into used from public.media where owner_id = new.owner_id;
  select storage_mb into cap from public.plan_limits where plan = public.effective_plan(new.owner_id);
  if used + new.size > cap::bigint * 1048576 then raise exception 'Storage limit reached: % MB.', cap; end if;
  return new;
end $$;
drop trigger if exists media_quota on public.media;
create trigger media_quota before insert on public.media for each row execute function public.enforce_media_quota();

-- Inactive guests (no sign-in for 30 days) — used by /api/cron for cleanup
create or replace function public.stale_guests(p_days int default 30) returns table(id uuid) language sql security definer set search_path = public, auth as $$
  select u.id from auth.users u where u.is_anonymous and coalesce(u.last_sign_in_at, u.created_at) < now() - make_interval(days => p_days) limit 500;
$$;
revoke execute on function public.stale_guests(int) from anon, authenticated;
