-- Paystack as a billing provider for EWD plans (alongside PayFast and Stripe). Safe to run more than once.
alter table public.profiles drop constraint if exists profiles_billing_provider_check;
alter table public.profiles add constraint profiles_billing_provider_check check (billing_provider in ('stripe', 'payfast', 'paystack'));
alter table public.subscriptions drop constraint if exists subscriptions_provider_check;
alter table public.subscriptions add constraint subscriptions_provider_check check (provider in ('stripe', 'payfast', 'paystack'));
