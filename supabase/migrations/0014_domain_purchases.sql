-- Buy a domain inside EWD (Domains.co.za reseller API).
-- One row per domain bought through EWD: the PayFast checkout, the registration, and yearly saved-card renewals.
-- Safe to run more than once.

create table if not exists public.domain_orders (
  id text primary key,                         -- PayFast m_payment_id / checkout id
  owner_id uuid not null references auth.users(id) on delete cascade,
  site_id text references public.sites(id) on delete set null,
  domain text not null,
  sld text not null,
  tld text not null,
  years int not null default 1,
  amount numeric(10,2) not null,               -- first payment
  renew_amount numeric(10,2) not null,         -- every yearly renewal
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'paid', 'registering', 'registered', 'failed', 'renewal_failed', 'expired', 'cancelled')),
  registrant jsonb not null default '{}'::jsonb,
  card_token text,                             -- PayFast tokenization agreement for renewals
  auto_renew boolean not null default true,
  expires_at timestamptz,
  renewal_attempts int not null default 0,
  reminded_for timestamptz,
  last_payment_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists domain_orders_owner_idx on public.domain_orders (owner_id);
create index if not exists domain_orders_expiry_idx on public.domain_orders (expires_at) where status in ('registered', 'renewal_failed');
-- A domain can only be in the middle of being bought, or owned, once.
create unique index if not exists domain_orders_live_domain on public.domain_orders (domain) where status in ('paid', 'registering', 'registered', 'renewal_failed');

-- Bought domains are connected by EWD itself (DNS is set through the registrar), so the dashboard can say so.
alter table public.domains add column if not exists purchased boolean not null default false;

alter table public.domain_orders enable row level security;
drop policy if exists "domain_orders_owner_read" on public.domain_orders;
create policy "domain_orders_owner_read" on public.domain_orders for select using (owner_id = auth.uid());
-- No browser inserts or updates: the server (service role) creates orders, PayFast notifications fulfil them.
-- The browser may read everything except the saved-card token and the registrant's details.
alter table public.domain_orders add column if not exists has_card boolean generated always as (card_token is not null) stored;
revoke all on public.domain_orders from anon, authenticated;
grant select (id, owner_id, site_id, domain, status, auto_renew, expires_at, renew_amount, has_card, created_at) on public.domain_orders to authenticated;
