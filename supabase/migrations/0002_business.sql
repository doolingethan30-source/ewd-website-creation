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
