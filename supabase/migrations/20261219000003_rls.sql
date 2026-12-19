-- Row Level Security. The app only reads: every table is SELECT-only for `authenticated`,
-- except two narrow column updates (own profile fields, notification read flag).
-- `anon` gets nothing.

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.employments enable row level security;
alter table public.agreements enable row level security;
alter table public.invitations enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.profiles, public.households, public.employments, public.agreements,
  public.invitations, public.notifications, public.audit_events from anon, authenticated;

grant select on public.profiles, public.households, public.employments, public.agreements,
  public.invitations, public.notifications, public.audit_events to authenticated;

grant update (full_name, preferred_language, default_view) on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- profiles: only your own row. Other people's names reach you through RPCs that return
-- only what that relationship needs.
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy households_select_owner on public.households
  for select to authenticated using (owner_id = (select auth.uid()));

create policy employments_select_party on public.employments
  for select to authenticated
  using (owner_id = (select auth.uid()) or helper_id = (select auth.uid()));

create policy agreements_select_party on public.agreements
  for select to authenticated using (private.is_party(employment_id));

-- Owners see their own invitations. Invited helpers see theirs via my_pending_invitations().
create policy invitations_select_owner on public.invitations
  for select to authenticated using (private.is_owner(employment_id));

create policy notifications_select_own on public.notifications
  for select to authenticated using (recipient_id = (select auth.uid()));
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));

create policy audit_select_party on public.audit_events
  for select to authenticated using (private.is_party(employment_id));
