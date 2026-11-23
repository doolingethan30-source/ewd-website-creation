-- Collaborators (team members with roles) on Starter (2), Pro (5) and Business (unlimited).
-- Free accounts and guests cannot invite. Existing collaborators keep their access; the limit
-- applies to new invitations. Safe to run more than once.

alter table public.plan_limits add column if not exists collaborators int not null default 0;
update public.plan_limits set collaborators = case plan
  when 'starter' then 2 when 'pro' then 5 when 'business' then 999 else 0 end;

create or replace function public.enforce_collaborator_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare lim int; n int;
begin
  select collaborators into lim from public.plan_limits where plan = public.effective_plan(new.owner_id);
  lim := coalesce(lim, 0);
  if lim = 0 then raise exception 'Collaborators are available on Starter, Pro and Business.'; end if;
  select count(*) into n from public.team_members where owner_id = new.owner_id;
  if n >= lim then raise exception 'Your plan includes % collaborator(s). Upgrade to invite more.', lim; end if;
  return new;
end $$;
drop trigger if exists team_collaborator_limit on public.team_members;
create trigger team_collaborator_limit before insert on public.team_members for each row execute function public.enforce_collaborator_limit();
