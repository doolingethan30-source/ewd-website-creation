-- API access for EWD tables. Needed when the Supabase project was created without
-- "Grant API access to new tables automatically". Row Level Security still decides which rows
-- each user can see; the column- and function-level restrictions below are re-applied.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;

-- Re-apply restrictions
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;
revoke all on public.site_members from anon, authenticated;
revoke select on public.published_sites from anon, authenticated;
grant select (site_id, slug, custom_domain, document, published_at) on public.published_sites to anon, authenticated;
revoke execute on function public.charge_ai_credits(uuid, int, text, text) from anon, authenticated;
revoke execute on function public.stale_guests(int) from anon, authenticated;
