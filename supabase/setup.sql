-- EWD Website Creation — complete database setup (migrations 0001–0006).
-- Run ONCE in a NEW, empty Supabase project: SQL Editor → New query → paste all → Run.

-- ===================== supabase/migrations/0001_init.sql =====================
-- ============================================================================
-- EWD Website Creation — initial schema
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Every table has row-level security. Tenant isolation: users only ever see
-- rows they own; public visitors only see published snapshots.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------- Plans (limits mirrored from src/core/plans.ts) ----------
create table if not exists public.plan_limits (
  plan text primary key,
  sites int not null,
  pages_per_site int not null,
  ai_credits int not null,
  custom_domains int not null,
  storage_mb int not null
);
insert into public.plan_limits values
  ('free', 1, 3, 15, 0, 100),
  ('starter', 3, 15, 150, 1, 2000),
  ('pro', 10, 50, 600, 10, 10000),
  ('business', 50, 200, 3000, 50, 50000)
on conflict (plan) do update set sites = excluded.sites, pages_per_site = excluded.pages_per_site, ai_credits = excluded.ai_credits, custom_domains = excluded.custom_domains, storage_mb = excluded.storage_mb;
alter table public.plan_limits enable row level security;
create policy "plan limits readable" on public.plan_limits for select using (true);

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text default '',
  plan text not null default 'free' references public.plan_limits(plan),
  billing_provider text check (billing_provider in ('stripe', 'payfast')),
  stripe_customer_id text unique,
  payfast_token text,
  ai_credits_used int not null default 0,
  ai_credits_period_start timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
-- Users may only change their display name; plan & credits are server-managed.
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Sites ----------
create table if not exists public.sites (
  id text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{0,46}[a-z0-9])?$'),
  document jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sites_owner_idx on public.sites(owner_id);
alter table public.sites enable row level security;
create policy "own sites select" on public.sites for select using (auth.uid() = owner_id);
create policy "own sites insert" on public.sites for insert with check (auth.uid() = owner_id);
create policy "own sites update" on public.sites for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own sites delete" on public.sites for delete using (auth.uid() = owner_id);

-- Plan enforcement in the database so it cannot be bypassed from the client.
create or replace function public.enforce_site_limits() returns trigger language plpgsql security definer set search_path = public as $$
declare lim record; n int;
begin
  select l.* into lim from public.profiles p join public.plan_limits l on l.plan = p.plan where p.id = new.owner_id;
  if tg_op = 'INSERT' then
    select count(*) into n from public.sites where owner_id = new.owner_id;
    if n >= lim.sites then raise exception 'Site limit reached: your plan allows % site(s). Upgrade to create more.', lim.sites; end if;
  end if;
  if jsonb_array_length(new.document->'pages') > lim.pages_per_site then
    raise exception 'Page limit reached: your plan allows % pages per site.', lim.pages_per_site;
  end if;
  -- status/published_at are only changed by the publish API (service role)
  if tg_op = 'UPDATE' and auth.role() <> 'service_role' then
    new.status := old.status; new.published_at := old.published_at;
  end if;
  return new;
end $$;
drop trigger if exists sites_limits on public.sites;
create trigger sites_limits before insert or update on public.sites for each row execute function public.enforce_site_limits();

create or replace function public.slug_available(p_slug text, p_site text default null) returns boolean language sql security definer set search_path = public as $$
  select not exists (select 1 from public.sites where slug = p_slug and (p_site is null or id <> p_site));
$$;
grant execute on function public.slug_available(text, text) to anon, authenticated;

-- ---------- Versions ----------
create table if not exists public.site_versions (
  id text primary key,
  site_id text not null references public.sites on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,
  label text not null,
  kind text not null check (kind in ('manual', 'autosave', 'publish', 'ai')),
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists versions_site_idx on public.site_versions(site_id, created_at desc);
alter table public.site_versions enable row level security;
create policy "own versions" on public.site_versions for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id and exists (select 1 from public.sites s where s.id = site_id and s.owner_id = auth.uid()));

-- ---------- Published snapshots (public read) ----------
create table if not exists public.published_sites (
  site_id text primary key references public.sites on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,
  slug text not null unique,
  custom_domain text unique,
  document jsonb not null,
  published_at timestamptz not null default now()
);
alter table public.published_sites enable row level security;
create policy "published sites are public" on public.published_sites for select using (true);
-- writes happen only via the service role in /api/publish

-- ---------- Custom domains ----------
create table if not exists public.domains (
  site_id text primary key references public.sites on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,
  domain text not null unique,
  status text not null default 'pending' check (status in ('pending', 'verified', 'active', 'failed')),
  verification_token text not null,
  ssl_status text not null default 'none' check (ssl_status in ('none', 'provisioning', 'active')),
  checked_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.domains enable row level security;
create policy "own domains read" on public.domains for select using (auth.uid() = owner_id);

-- ---------- Media ----------
create table if not exists public.media (
  id text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  path text not null,
  url text not null,
  kind text not null,
  size bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.media enable row level security;
create policy "own media" on public.media for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

insert into storage.buckets (id, name, public, file_size_limit) values ('media', 'media', true, 15728640) on conflict (id) do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media own upload" on storage.objects for insert with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media own delete" on storage.objects for delete using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Reusable components ----------
create table if not exists public.components (
  id text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  block jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.components enable row level security;
create policy "own components" on public.components for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- ---------- Form submissions (inserted by /api/forms/submit) ----------
create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  site_id text not null references public.sites on delete cascade,
  form text not null,
  data jsonb not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists subs_site_idx on public.form_submissions(site_id, created_at desc);
alter table public.form_submissions enable row level security;
create policy "owners read submissions" on public.form_submissions for select using (exists (select 1 from public.sites s where s.id = site_id and s.owner_id = auth.uid()));
create policy "owners delete submissions" on public.form_submissions for delete using (exists (select 1 from public.sites s where s.id = site_id and s.owner_id = auth.uid()));

-- ---------- Analytics ----------
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  site_id text not null references public.sites on delete cascade,
  path text not null,
  visitor text not null,
  referrer text,
  created_at timestamptz not null default now()
);
create index if not exists views_site_idx on public.page_views(site_id, created_at desc);
alter table public.page_views enable row level security;
create policy "owners read views" on public.page_views for select using (exists (select 1 from public.sites s where s.id = site_id and s.owner_id = auth.uid()));

-- ---------- Billing ----------
create table if not exists public.subscriptions (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  provider text not null check (provider in ('stripe', 'payfast')),
  plan text not null references public.plan_limits(plan),
  status text not null,
  current_period_end timestamptz,
  raw jsonb,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
create policy "own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  action text not null,
  credits int not null,
  model text,
  created_at timestamptz not null default now()
);
alter table public.ai_usage enable row level security;
create policy "own ai usage" on public.ai_usage for select using (auth.uid() = user_id);

-- Atomic credit charge used by the AI API routes (service role).
create or replace function public.charge_ai_credits(p_user uuid, p_cost int, p_action text, p_model text) returns int language plpgsql security definer set search_path = public as $$
declare prof record; lim int;
begin
  select * into prof from public.profiles where id = p_user for update;
  select ai_credits into lim from public.plan_limits where plan = prof.plan;
  if prof.ai_credits_period_start < now() - interval '30 days' then
    update public.profiles set ai_credits_used = 0, ai_credits_period_start = now() where id = p_user;
    prof.ai_credits_used := 0;
  end if;
  if prof.ai_credits_used + p_cost > lim then
    raise exception 'AI credit limit reached (% per month). Upgrade your plan for more.', lim;
  end if;
  update public.profiles set ai_credits_used = ai_credits_used + p_cost where id = p_user;
  insert into public.ai_usage (user_id, action, credits, model) values (p_user, p_action, p_cost, p_model);
  return lim - prof.ai_credits_used - p_cost;
end $$;
revoke execute on function public.charge_ai_credits(uuid, int, text, text) from anon, authenticated;

-- ===================== supabase/migrations/0002_business.sql =====================
-- ============================================================================
-- EWD Website Creation — business platform (commerce, bookings, CRM, marketing,
-- members, team). Run after 0001_init.sql.
-- ============================================================================

-- ---------- Team members & permissions ----------
create table if not exists public.team_members (
  id text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  email text not null,
  user_id uuid references auth.users on delete set null,
  role text not null check (role in ('admin', 'editor', 'staff', 'viewer')),
  status text not null default 'invited' check (status in ('invited', 'active')),
  invited_at timestamptz not null default now(),
  unique (owner_id, email)
);
alter table public.team_members enable row level security;
create policy "owner manages team" on public.team_members for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "member sees own membership" on public.team_members for select using (auth.uid() = user_id);

-- Link invitations when the invited person signs up / signs in.
create or replace function public.link_team_invites() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.team_members set user_id = new.id, status = 'active' where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;
drop trigger if exists on_auth_user_link_team on auth.users;
create trigger on_auth_user_link_team after insert on auth.users for each row execute function public.link_team_invites();

-- Role check: does the current user have one of `roles` on the site's owner account (or own it)?
create or replace function public.site_role_ok(p_site text, roles text[]) returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.sites s
    where s.id = p_site and (
      s.owner_id = auth.uid()
      or exists (select 1 from public.team_members t where t.owner_id = s.owner_id and t.user_id = auth.uid() and t.status = 'active' and t.role = any(roles))
    )
  );
$$;
grant execute on function public.site_role_ok(text, text[]) to authenticated;

-- Team access to sites (editors/admins can edit; staff/viewers can read)
create policy "team reads sites" on public.sites for select using (public.site_role_ok(id, array['admin','editor','staff','viewer']));
create policy "team edits sites" on public.sites for update using (public.site_role_ok(id, array['admin','editor'])) with check (public.site_role_ok(id, array['admin','editor']));

-- ---------- Business records (orders, bookings, contacts, deals, invoices, campaigns…) ----------
create table if not exists public.biz_records (
  id text primary key,
  site_id text not null references public.sites on delete cascade,
  kind text not null check (kind in ('contact','order','coupon','giftcard','cart','booking','rsvp','deal','invoice','activity','campaign','automation','job','outbox','member','download','progress')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists biz_site_kind_idx on public.biz_records(site_id, kind, created_at desc);
create index if not exists biz_email_idx on public.biz_records ((data->>'email')) where kind in ('contact','member','cart');
create index if not exists biz_token_idx on public.biz_records ((data->>'token')) where kind in ('booking','cart');
alter table public.biz_records enable row level security;

-- Owners and admins: everything. Editors/staff: operational data. Member password hashes are never readable from the browser.
create policy "biz read" on public.biz_records for select using (
  kind <> 'member' and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','rsvp','activity','deal','invoice','cart') and public.site_role_ok(site_id, array['staff','viewer']))
  )
);
create policy "biz write" on public.biz_records for insert with check (
  kind not in ('member','job','outbox') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
create policy "biz update" on public.biz_records for update using (
  kind not in ('member','job','outbox') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
create policy "biz delete" on public.biz_records for delete using (public.site_role_ok(site_id, array['admin','editor']));

-- Members list for owners without password material
create or replace view public.site_members as
  select id, site_id, data->>'email' as email, data->>'name' as name, data->'progress' as progress, created_at
  from public.biz_records where kind = 'member';
alter view public.site_members set (security_invoker = false);
revoke all on public.site_members from anon, authenticated;
create or replace function public.list_site_members(p_site text) returns setof public.site_members language sql stable security definer set search_path = public as $$
  select * from public.site_members where site_id = p_site and public.site_role_ok(p_site, array['admin','editor','staff']);
$$;
grant execute on function public.list_site_members(text) to authenticated;

-- ---------- Members-only content is kept out of the public snapshot ----------
alter table public.published_sites add column if not exists private_document jsonb;
revoke select on public.published_sites from anon, authenticated;
grant select (site_id, slug, custom_domain, document, published_at) on public.published_sites to anon, authenticated;

-- Team reads for form submissions / analytics
create policy "team reads submissions" on public.form_submissions for select using (public.site_role_ok(site_id, array['admin','editor','staff']));
create policy "team reads views" on public.page_views for select using (public.site_role_ok(site_id, array['admin','editor','staff','viewer']));

-- ===================== supabase/migrations/0003_guests.sql =====================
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

-- ===================== supabase/migrations/0004_templates.sql =====================
-- EWD Website Creation — template library management
-- Built-in templates ship with the app. This table stores administrator-managed
-- templates, edits to built-ins, hidden built-ins and usage counts.

alter table public.profiles add column if not exists is_admin boolean not null default false;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

create table if not exists public.templates (
  id text primary key check (id ~ '^[a-z0-9-]{2,48}$'),
  data jsonb,                              -- full TemplateDef; null = built-in override (hidden / usage only)
  hidden boolean not null default false,   -- hidden built-ins & unpublished customs
  uses integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index if not exists templates_status_idx on public.templates ((data->>'status'));

alter table public.templates enable row level security;

-- Everyone (including guests and logged-out visitors) can read published templates.
drop policy if exists "templates readable" on public.templates;
create policy "templates readable" on public.templates for select
  using (public.is_admin() or (not hidden and coalesce(data->>'status', 'published') = 'published'));

-- Only administrators write. (The /api/templates route also validates content.)
drop policy if exists "templates admin write" on public.templates;
create policy "templates admin write" on public.templates for all
  using (public.is_admin()) with check (public.is_admin());

-- Usage counter callable by anyone; only touches the counter.
create or replace function public.use_template(tid text) returns void language sql security definer set search_path = public as $$
  insert into public.templates (id, data, hidden, uses) values (tid, null, false, 1)
  on conflict (id) do update set uses = public.templates.uses + 1;
$$;
revoke all on function public.use_template(text) from public;
grant execute on function public.use_template(text) to anon, authenticated;

-- Make someone an administrator:
--   update public.profiles set is_admin = true where email = 'you@example.com';

-- ===================== supabase/migrations/0005_platform.sql =====================
-- Phase 1 platform expansion: reviews, waitlists, developer platform (API keys, webhooks, deliveries),
-- richer analytics. Safe to run on an existing database.

-- ---------- New business record kinds ----------
alter table public.biz_records drop constraint if exists biz_records_kind_check;
alter table public.biz_records add constraint biz_records_kind_check check (kind in (
  'contact','order','coupon','giftcard','cart','booking','rsvp','deal','invoice','activity','campaign','automation','job','outbox','member','download','progress',
  'review','waitlist','apikey','webhook','delivery'
));

-- Secrets (API key hashes, webhook signing secrets) are never readable or writable from the browser.
-- Only the server (service role) creates them; owners see redacted copies through the API.
drop policy if exists "biz read" on public.biz_records;
create policy "biz read" on public.biz_records for select using (
  kind not in ('member','apikey','webhook') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','rsvp','activity','deal','invoice','cart','review','waitlist') and public.site_role_ok(site_id, array['staff','viewer']))
  )
);
drop policy if exists "biz write" on public.biz_records;
create policy "biz write" on public.biz_records for insert with check (
  kind not in ('member','job','outbox','apikey','webhook','delivery') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz update" on public.biz_records;
create policy "biz update" on public.biz_records for update using (
  kind not in ('member','job','outbox','apikey','webhook','delivery') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);

create index if not exists biz_apikey_prefix_idx on public.biz_records ((data->>'prefix')) where kind = 'apikey';

-- ---------- Analytics: sources, devices, conversions ----------
alter table public.page_views add column if not exists source text;
alter table public.page_views add column if not exists device text;
alter table public.page_views add column if not exists country text;
alter table public.page_views add column if not exists event text; -- null = page view; otherwise a conversion name
create index if not exists views_site_event_idx on public.page_views(site_id, event, created_at desc);

-- ===================== supabase/migrations/0006_reserved_slugs.sql =====================
-- Reserved subdomains (platform + main-domain services such as the agency site, cPanel and email).
-- Mirrors src/core/slugs.ts. Enforced in the database so no client can bypass it.
create or replace function public.slug_reserved(p_slug text) returns boolean language sql immutable as $$
  select lower(p_slug) = any (array[
    'app','www','api','admin','cname','dashboard','login','signup','auth','help','support','docs','status','blog','billing',
    'mail','webmail','email','smtp','imap','pop','pop3','mx','autodiscover','autoconfig','cpanel','whm','webdisk','cpcalendars','cpcontacts',
    'ftp','sftp','ns','ns1','ns2','dns','cdn','static','assets','media','files','img','images','dev','staging','test','preview',
    'send','bounce','em','resend','rsend','kairos','locked','ewd','ewdmarketing','sites','store','shop-admin','secure','account','accounts'
  ]) or p_slug like 'xn--%';
$$;

alter table public.sites drop constraint if exists sites_slug_not_reserved;
alter table public.sites add constraint sites_slug_not_reserved check (not public.slug_reserved(slug)) not valid;

create or replace function public.slug_available(p_slug text, p_site text default null) returns boolean language sql security definer set search_path = public as $$
  select not public.slug_reserved(p_slug) and not exists (select 1 from public.sites where slug = p_slug and (p_site is null or id <> p_site));
$$;
grant execute on function public.slug_available(text, text) to anon, authenticated;


-- ===================== supabase/migrations/0007_api_grants.sql =====================
-- API access for EWD tables. Needed when the Supabase project was created without
-- "Grant API access to new tables automatically". Row Level Security still decides which rows
-- each user can see; the column- and function-level restrictions below are re-applied.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;

-- Re-apply restrictions
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;
revoke all on public.site_members from anon, authenticated;
revoke select on public.published_sites from anon, authenticated;
grant select (site_id, slug, custom_domain, document, published_at) on public.published_sites to anon, authenticated;
revoke execute on function public.charge_ai_credits(uuid, int, text, text) from anon, authenticated;
revoke execute on function public.stale_guests(int) from anon, authenticated;

-- ===================== supabase/migrations/0008_site_payments.sql =====================
-- Per-site payment accounts: each website owner connects THEIR OWN PayFast merchant account,
-- so shop orders, booking deposits and event tickets are paid to the business — never to EWD.
-- Credentials are encrypted by the server and stored as kind 'paycfg', which the browser can never read or write.
-- Safe to run more than once.

alter table public.biz_records drop constraint if exists biz_records_kind_check;
alter table public.biz_records add constraint biz_records_kind_check check (kind in (
  'contact','order','coupon','giftcard','cart','booking','rsvp','deal','invoice','activity','campaign','automation','job','outbox','member','download','progress',
  'review','waitlist','apikey','webhook','delivery','paycfg'
));

drop policy if exists "biz read" on public.biz_records;
create policy "biz read" on public.biz_records for select using (
  kind not in ('member','apikey','webhook','paycfg') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','rsvp','activity','deal','invoice','cart','review','waitlist') and public.site_role_ok(site_id, array['staff','viewer']))
  )
);
drop policy if exists "biz write" on public.biz_records;
create policy "biz write" on public.biz_records for insert with check (
  kind not in ('member','job','outbox','apikey','webhook','delivery','paycfg') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz update" on public.biz_records;
create policy "biz update" on public.biz_records for update using (
  kind not in ('member','job','outbox','apikey','webhook','delivery','paycfg') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz delete" on public.biz_records;
create policy "biz delete" on public.biz_records for delete using (kind <> 'paycfg' and public.site_role_ok(site_id, array['admin','editor']));

-- ===================== supabase/migrations/0009_paystack.sql =====================
-- Paystack as a billing provider for EWD plans (alongside PayFast and Stripe). Safe to run more than once.
alter table public.profiles drop constraint if exists profiles_billing_provider_check;
alter table public.profiles add constraint profiles_billing_provider_check check (billing_provider in ('stripe', 'payfast', 'paystack'));
alter table public.subscriptions drop constraint if exists subscriptions_provider_check;
alter table public.subscriptions add constraint subscriptions_provider_check check (provider in ('stripe', 'payfast', 'paystack'));
