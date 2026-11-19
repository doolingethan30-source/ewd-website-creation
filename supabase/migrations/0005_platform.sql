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
