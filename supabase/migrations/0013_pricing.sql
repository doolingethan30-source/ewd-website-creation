-- New pricing (Nov 2026): premium websites, longer terms, welcome offer, new limits, AI token tracking.
-- Safe to run more than once. Run after 0012_collaborators.sql.

-- ---------- Plan limits ----------
alter table public.plan_limits add column if not exists premium_sites int not null default 0;
update public.plan_limits set
  sites           = case plan when 'guest' then 1 when 'free' then 1 when 'starter' then 10 when 'pro' then 15 when 'business' then 25 else sites end,
  published_sites = case plan when 'guest' then 0 when 'free' then 1 when 'starter' then 10 when 'pro' then 15 when 'business' then 25 else published_sites end,
  ai_credits      = case plan when 'guest' then 20 when 'free' then 20 when 'starter' then 200 when 'pro' then 300 when 'business' then 500 else ai_credits end,
  storage_mb      = case plan when 'guest' then 25 when 'free' then 500 when 'starter' then 2000 when 'pro' then 25000 when 'business' then 100000 else storage_mb end,
  custom_domains  = case plan when 'starter' then 1 when 'pro' then 1 when 'business' then 2 else 0 end,
  premium_sites   = case plan when 'starter' then 1 when 'pro' then 1 when 'business' then 2 else 0 end;

-- ---------- Premium websites + welcome offer on the profile (server-managed; users cannot update profiles) ----------
alter table public.profiles add column if not exists premium_sites text[] not null default '{}';
alter table public.profiles add column if not exists welcome_claimed_at timestamptz;
alter table public.profiles add column if not exists welcome_used_at timestamptz;

-- Paying customers today: their first premium website is the one with a custom domain, else the most recently published, else the newest.
with ranked as (
  select s.owner_id, s.id, row_number() over (partition by s.owner_id order by (d.domain is not null) desc, s.published_at desc nulls last, s.updated_at desc) as rn
  from public.sites s left join public.domains d on d.site_id = s.id
)
update public.profiles p set premium_sites = coalesce((
  select array_agg(r.id order by r.rn) from ranked r
  where r.owner_id = p.id and r.rn <= (select l.premium_sites from public.plan_limits l where l.plan = p.plan)
), '{}')
where p.plan <> 'free' and cardinality(p.premium_sites) = 0;

-- One welcome offer per person: emails are normalised (lower case, Gmail dots and +tags removed) before they are recorded.
create table if not exists public.welcome_claims (
  email_norm text primary key,
  user_id uuid not null references auth.users on delete cascade,
  ip_hash text,
  claimed_at timestamptz not null default now(),
  used_at timestamptz
);
create index if not exists welcome_claims_ip on public.welcome_claims (ip_hash, claimed_at);
alter table public.welcome_claims enable row level security; -- server only, no policies

-- ---------- Checkouts: what the server agreed to charge, so payment notifications are checked against it ----------
create table if not exists public.billing_checkouts (
  id text primary key,                 -- PayFast m_payment_id
  user_id uuid not null references auth.users on delete cascade,
  plan text not null references public.plan_limits(plan),
  term text not null check (term in ('month', 'year', '2year', '3year')),
  amount_first numeric(10,2) not null,
  amount_renew numeric(10,2) not null,
  welcome boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.billing_checkouts enable row level security; -- server only

-- ---------- Subscriptions: term, renewal price and the saved-card token for 2/3 year plans ----------
alter table public.subscriptions add column if not exists term text;
alter table public.subscriptions add column if not exists renew_amount numeric(10,2);
alter table public.subscriptions add column if not exists auto_renew boolean not null default true;
alter table public.subscriptions add column if not exists card_token text;
alter table public.subscriptions add column if not exists renewal_attempts int not null default 0;
alter table public.subscriptions add column if not exists reminded_for timestamptz;
alter table public.subscriptions add column if not exists last_payment_id text;

-- ---------- AI token tracking ----------
alter table public.ai_usage add column if not exists input_tokens int;
alter table public.ai_usage add column if not exists output_tokens int;
alter table public.ai_usage add column if not exists cache_read_tokens int;
alter table public.ai_usage add column if not exists cache_write_tokens int;
alter table public.ai_usage alter column credits set default 0;
