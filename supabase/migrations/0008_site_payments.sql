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
