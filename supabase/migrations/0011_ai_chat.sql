-- AI chat assistant on published sites: visitor conversations are stored as kind 'chat'.
-- Only the server writes them (the visitor never touches the table directly). The owner and their
-- team can read them; owners and admins/editors can delete them. Safe to run more than once.

alter table public.biz_records drop constraint if exists biz_records_kind_check;
alter table public.biz_records add constraint biz_records_kind_check check (kind in (
  'contact','order','coupon','giftcard','cart','booking','rsvp','deal','invoice','activity','campaign','automation','job','outbox','member','download','progress',
  'review','waitlist','apikey','webhook','delivery','paycfg','paylink','chat'
)) not valid; -- existing rows aren't re-checked (older databases can hold a retired kind); every new row is

drop policy if exists "biz read" on public.biz_records;
create policy "biz read" on public.biz_records for select using (
  kind not in ('member','apikey','webhook','paycfg') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','rsvp','activity','deal','invoice','cart','review','waitlist','paylink','chat') and public.site_role_ok(site_id, array['staff','viewer']))
  )
);
drop policy if exists "biz write" on public.biz_records;
create policy "biz write" on public.biz_records for insert with check (
  kind not in ('member','job','outbox','apikey','webhook','delivery','paycfg','paylink','chat') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz update" on public.biz_records;
create policy "biz update" on public.biz_records for update using (
  kind not in ('member','job','outbox','apikey','webhook','delivery','paycfg','paylink','chat') and (
    public.site_role_ok(site_id, array['admin','editor']) or
    (kind in ('contact','order','booking','activity','deal','invoice') and public.site_role_ok(site_id, array['staff']))
  )
);
drop policy if exists "biz delete" on public.biz_records;
create policy "biz delete" on public.biz_records for delete using (kind not in ('paycfg','paylink') and public.site_role_ok(site_id, array['admin','editor']));
