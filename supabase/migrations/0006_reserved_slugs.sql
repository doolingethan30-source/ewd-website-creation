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
