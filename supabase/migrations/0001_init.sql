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
