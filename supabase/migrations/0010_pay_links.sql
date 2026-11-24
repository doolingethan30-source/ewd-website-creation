-- Pay links: payment requests a website owner sends (usually on WhatsApp); the customer pays on the website
-- through the owner's own PayFast account. Stored as kind 'paylink'.
-- Only the server creates and updates them, so a link can only become "paid" from a verified PayFast notification.
-- The owner and their team can read them. Safe to run more than once.

alter table public.biz_records drop constraint if exists biz_records_kind_check;
alter table public.biz_records add constraint biz_records_kind_check check (kind in (
  'contact','order','coupon','giftcard','cart','booking','rsvp','deal','invoice','activity','campaign','automation','job','outbox','member','download','progress',
  'review','waitlist','apikey','webhook','delivery','paycfg','paylink'
)) not valid; -- existing rows aren't re-checked (older databases can hold a retired kind); every new row is

drop policy if exists "biz read" on public.biz_records;
create policy "biz read" on public.biz_records for select using (
  kind not in ('member','apikey','webhook','paycfg') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','rsvp','activity','deal','invoice','cart','review','waitlist','paylink') and public.site_role_ok(site_id, array['staff','viewer']))
  )
);
drop policy if exists "biz write" on public.biz_records;
create policy "biz write" on public.biz_records for insert with check (
  kind not in ('member','job','outbox','apikey','webhook','delivery','paycfg','paylink') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz update" on public.biz_records;
create policy "biz update" on public.biz_records for update using (
  kind not in ('member','job','outbox','apikey','webhook','delivery','paycfg','paylink') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz delete" on public.biz_records;
create policy "biz delete" on public.biz_records for delete using (kind not in ('paycfg','paylink') and public.site_role_ok(site_id, array['admin','editor']));

create index if not exists biz_paylink_code_idx on public.biz_records ((data->>'code')) where kind = 'paylink';
