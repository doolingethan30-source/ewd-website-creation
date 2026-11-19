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
