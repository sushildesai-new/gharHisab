-- Sign-in without phone codes (username & password, Google, Apple) and invite codes.
--
-- Before: a verified phone number (SMS code) linked a helper to an owner's invitation.
-- Now: phone numbers are typed in by users and NOT verified, so they never grant access.
-- An owner gets a 6-character invite code and passes it on themselves (by voice or their
-- own WhatsApp/SMS); only someone holding the code can join. Wrong guesses are throttled.

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
alter table public.profiles alter column phone drop not null;
-- Unverified, so not unique: anyone could type anyone's number.
alter table public.profiles drop constraint profiles_phone_key;
alter table public.profiles add constraint profiles_phone_valid check (phone is null or private.is_valid_phone(phone));
alter table public.profiles add column username text unique
  check (username is null or username ~ '^[a-z0-9_.]{3,20}$');
comment on column public.profiles.phone is 'Entered by the user. Not verified; never used to grant access.';
grant update (phone) on public.profiles to authenticated;
-- The phone check runs as the signed-in user when they edit their own profile.
grant execute on function private.is_valid_phone(text) to authenticated;

-- Every new user gets a profile: username from password sign-up, name from Google/Apple.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_username text := lower(nullif(btrim(v_meta ->> 'username'), ''));
  v_name text := nullif(btrim(coalesce(v_meta ->> 'full_name', v_meta ->> 'name', '')), '');
begin
  if v_username is not null and v_username !~ '^[a-z0-9_.]{3,20}$' then v_username := null; end if;
  if v_name is not null and char_length(v_name) > 80 then v_name := left(v_name, 80); end if;
  insert into public.profiles (id, username, full_name, phone)
  values (new.id, v_username, v_name,
          case when private.is_valid_phone('+' || ltrim(coalesce(new.phone, ''), '+'))
               then '+' || ltrim(new.phone, '+') end)
  on conflict (id) do nothing;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Recovery email (optional; only used to reset a forgotten password)
-- ---------------------------------------------------------------------------
create table private.account_recovery (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  updated_at timestamptz not null default now()
);

create function public.set_recovery_email(p_email text) returns void
language plpgsql security definer
set search_path = ''
as $$
declare v_email text := lower(nullif(btrim(coalesce(p_email, '')), ''));
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  if v_email is null then
    delete from private.account_recovery where user_id = auth.uid();
    return;
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    perform private.raise_error('invalid_email');
  end if;
  insert into private.account_recovery (user_id, email) values (auth.uid(), v_email)
  on conflict (user_id) do update set email = excluded.email, updated_at = now();
end $$;

create function public.my_recovery_email() returns text
language sql stable security definer
set search_path = ''
as $$ select email from private.account_recovery where user_id = auth.uid() $$;

-- For the password-reset Edge Function only (service role): the recovery email for a username,
-- or null. At most 3 reset emails per username per hour, so nobody can flood an inbox.
create table private.reset_requests (
  username text not null,
  at timestamptz not null default now()
);
create index reset_requests_idx on private.reset_requests (username, at);

create function public.recovery_email_for_reset(p_username text) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_username text := lower(btrim(coalesce(p_username, '')));
  v_email text;
begin
  if (select count(*) from private.reset_requests
      where username = v_username and at > now() - interval '1 hour') >= 3 then
    return null;
  end if;
  insert into private.reset_requests (username) values (v_username);
  select r.email into v_email
    from public.profiles p join private.account_recovery r on r.user_id = p.id
   where p.username = v_username;
  return v_email;
end $$;

-- ---------------------------------------------------------------------------
-- Invitations: codes instead of phone matching
-- ---------------------------------------------------------------------------
alter table public.employments alter column helper_phone drop not null;
alter table public.employments drop constraint employments_helper_phone_check;
alter table public.employments add constraint employments_helper_phone_check
  check (helper_phone is null or private.is_valid_phone(helper_phone));
drop index public.employments_one_live;
create unique index employments_one_live on public.employments (household_id, helper_phone, work_type)
  where status in ('invited', 'active') and helper_phone is not null;

alter table public.invitations alter column phone drop not null;
alter table public.invitations drop constraint invitations_phone_check;
alter table public.invitations add constraint invitations_phone_check
  check (phone is null or private.is_valid_phone(phone));
drop index public.invitations_phone_pending_idx;
alter table public.invitations add column code text check (code ~ '^[A-HJKMNP-Z2-9]{6}$');
create unique index invitations_code_pending on public.invitations (code) where status = 'pending';

-- 6 characters without look-alikes (no I, L, O, 0, 1): 31^6 ≈ 887 million codes.
create function private.new_invite_code() returns text
language plpgsql volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    select string_agg(substr(v_alphabet, 1 + (get_byte(b, i) % 31), 1), '' order by i)
      into v_code
      from (select extensions.gen_random_bytes(6) as b) r, generate_series(0, 5) i;
    exit when not exists (select 1 from public.invitations where code = v_code and status = 'pending');
  end loop;
  return v_code;
end $$;

-- What a helper types, tidied: upper case, spaces and dashes removed.
create function private.clean_code(p text) returns text
language sql immutable
set search_path = ''
as $$ select upper(regexp_replace(coalesce(p, ''), '[\s-]', '', 'g')) $$;

-- Wrong-code throttle: more than 10 failed tries in an hour blocks further tries.
create table private.invite_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index invite_attempts_user_idx on private.invite_attempts (user_id, at);

create function private.check_invite_throttle() returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select count(*) from private.invite_attempts
      where user_id = auth.uid() and at > now() - interval '1 hour') >= 10 then
    perform private.raise_error('too_many_attempts');
  end if;
end $$;

-- A pending, unexpired invitation by code that the caller may answer (not their own).
-- Records a failed attempt otherwise. Note: the failure is recorded in a separate
-- statement that commits even when the caller's request then raises an error.
create function private.invitation_by_code(p_code text) returns public.invitations
language plpgsql security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  perform private.check_invite_throttle();
  select i.* into v_inv
    from public.invitations i join public.employments e on e.id = i.employment_id
   where i.code = private.clean_code(p_code) and i.status = 'pending'
     and i.expires_at > now() and e.owner_id <> auth.uid();
  return v_inv;
end $$;

-- ---------------------------------------------------------------------------
-- create_employment_with_invite: helper phone optional; returns the code.
-- ---------------------------------------------------------------------------
drop function public.create_employment_with_invite(text, text, public.work_type, text, date, bigint, smallint[], smallint);
create function public.create_employment_with_invite(
  p_helper_name text,
  p_helper_phone text,
  p_work_type public.work_type,
  p_work_type_other text,
  p_start_date date,
  p_monthly_salary_paise bigint,
  p_weekly_off_days smallint[],
  p_payment_due_day smallint
) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.today();
  v_phone text := nullif(btrim(coalesce(p_helper_phone, '')), '');
  v_household uuid;
  v_employment uuid;
  v_invitation uuid;
  v_code text;
  v_name text := btrim(coalesce(p_helper_name, ''));
  v_other text := nullif(btrim(coalesce(p_work_type_other, '')), '');
  v_offs smallint[];
begin
  if v_uid is null then perform private.raise_error('not_authenticated'); end if;
  if char_length(v_name) not between 1 and 80 then perform private.raise_error('invalid_name'); end if;
  if v_phone is not null and not private.is_valid_phone(v_phone) then perform private.raise_error('invalid_phone'); end if;
  if p_work_type = 'other' and v_other is null then perform private.raise_error('work_type_other_required'); end if;
  if p_work_type <> 'other' then v_other := null; end if;
  if p_start_date is null
     or p_start_date < (date_trunc('month', v_today) - interval '1 month')::date
     or p_start_date > v_today + 90 then
    perform private.raise_error('invalid_start_date');
  end if;
  if p_monthly_salary_paise is null or p_monthly_salary_paise not between 100 and 100000000 then
    perform private.raise_error('invalid_salary');
  end if;
  if p_payment_due_day is null or p_payment_due_day not between 1 and 31 then
    perform private.raise_error('invalid_payment_day');
  end if;
  select coalesce(array_agg(distinct d order by d), '{}') into v_offs from unnest(coalesce(p_weekly_off_days, '{}')) d;
  if not (v_offs <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]) or cardinality(v_offs) > 6 then
    perform private.raise_error('invalid_weekly_off');
  end if;
  if (select count(*) from public.invitations
      where created_by = v_uid and created_at > now() - interval '24 hours') >= 20 then
    perform private.raise_error('too_many_invitations');
  end if;

  select id into v_household from public.households where owner_id = v_uid order by created_at limit 1;
  if v_household is null then
    insert into public.households (owner_id) values (v_uid) returning id into v_household;
  end if;

  begin
    insert into public.employments
      (household_id, owner_id, helper_phone, helper_display_name, work_type, work_type_other, start_date)
    values (v_household, v_uid, v_phone, v_name, p_work_type, v_other, p_start_date)
    returning id into v_employment;
  exception when unique_violation then
    perform private.raise_error('already_added');
  end;

  insert into public.agreements
    (employment_id, version, monthly_salary_paise, weekly_off_days, payment_due_day, effective_from,
     status, proposed_by, owner_ack_at)
  values (v_employment, 1, p_monthly_salary_paise, v_offs, p_payment_due_day, p_start_date,
          'proposed', v_uid, now());

  v_code := private.new_invite_code();
  insert into public.invitations (employment_id, phone, code, expires_at, created_by)
  values (v_employment, v_phone, v_code, now() + interval '30 days', v_uid)
  returning id into v_invitation;

  perform private.audit(v_employment, 'employment', v_employment, 'created', null,
    jsonb_build_object('work_type', p_work_type, 'start_date', p_start_date,
                       'monthly_salary_paise', p_monthly_salary_paise));
  return jsonb_build_object('employment_id', v_employment, 'invitation_id', v_invitation, 'code', v_code);
end $$;

-- ---------------------------------------------------------------------------
-- find_invitation: preview what a code is for, before accepting.
-- ---------------------------------------------------------------------------
drop function public.my_pending_invitations();

create function public.find_invitation(p_code text)
returns table (
  invitation_id uuid,
  employment_id uuid,
  owner_name text,
  household_name text,
  work_type public.work_type,
  work_type_other text,
  start_date date,
  monthly_salary_paise bigint,
  weekly_off_days smallint[],
  payment_due_day smallint,
  expires_at timestamptz
)
language plpgsql security definer
set search_path = ''
as $$
declare v_inv public.invitations := private.invitation_by_code(p_code);
begin
  if v_inv.id is null then
    insert into private.invite_attempts (user_id) values (auth.uid());
    return;  -- empty result: the app shows "code not found"
  end if;
  return query
  select v_inv.id, e.id, coalesce(op.full_name, ''), h.name, e.work_type, e.work_type_other, e.start_date,
         a.monthly_salary_paise, a.weekly_off_days, a.payment_due_day, v_inv.expires_at
  from public.employments e
  join public.households h on h.id = e.household_id
  join public.profiles op on op.id = e.owner_id
  join public.agreements a on a.employment_id = e.id and a.version = 1
  where e.id = v_inv.employment_id;
end $$;

-- ---------------------------------------------------------------------------
-- respond_invitation: by code.
-- ---------------------------------------------------------------------------
drop function public.respond_invitation(uuid, boolean);
create function public.respond_invitation(p_code text, p_accept boolean)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.invitations := private.invitation_by_code(p_code);
  v_emp public.employments;
begin
  if p_accept is null then perform private.raise_error('invalid_request'); end if;
  if v_inv.id is null then
    -- Count the wrong guess (an error here would roll the count back) and report "not found"
    -- with a null result; the app maps null to invitation_not_found.
    insert into private.invite_attempts (user_id) values (v_uid);
    return null;
  end if;
  select * into v_inv from public.invitations where id = v_inv.id for update;
  if v_inv.status <> 'pending' then perform private.raise_error('invitation_not_pending'); end if;
  select * into v_emp from public.employments where id = v_inv.employment_id for update;

  update public.invitations
     set status = case when p_accept then 'accepted' else 'declined' end::public.invitation_status,
         responded_by = v_uid, responded_at = now()
   where id = v_inv.id;

  if p_accept then
    update public.employments set status = 'active', helper_id = v_uid where id = v_emp.id;
    update public.agreements set status = 'active', helper_ack_at = now()
     where employment_id = v_emp.id and version = 1;
    perform private.notify(v_emp.owner_id, 'invitation_accepted',
      jsonb_build_object('helper_name', v_emp.helper_display_name), v_emp.id, 'employment', v_emp.id);
  else
    update public.employments set status = 'declined' where id = v_emp.id;
    update public.agreements set status = 'declined' where employment_id = v_emp.id and version = 1;
    perform private.notify(v_emp.owner_id, 'invitation_declined',
      jsonb_build_object('helper_name', v_emp.helper_display_name), v_emp.id, 'employment', v_emp.id);
  end if;

  perform private.audit(v_emp.id, 'invitation', v_inv.id,
    case when p_accept then 'accepted' else 'declined' end, null, null);
  return v_emp.id;
end $$;

-- ---------------------------------------------------------------------------
-- renew_invitation_code: owner replaces a code (e.g. shared with the wrong person).
-- ---------------------------------------------------------------------------
create function public.renew_invitation_code(p_employment_id uuid) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_emp public.employments;
  v_code text;
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  select * into v_emp from public.employments where id = p_employment_id for update;
  if v_emp.id is null or v_emp.owner_id <> auth.uid() then perform private.raise_error('not_found'); end if;
  if v_emp.status <> 'invited' then perform private.raise_error('invitation_not_pending'); end if;
  v_code := private.new_invite_code();
  update public.invitations set code = v_code, expires_at = now() + interval '30 days'
   where employment_id = v_emp.id and status = 'pending';
  perform private.audit(v_emp.id, 'invitation', v_emp.id, 'code_renewed', null, null);
  return v_code;
end $$;

-- The owner's current code for an invited employment.
create function public.invitation_code(p_employment_id uuid) returns text
language sql stable security definer
set search_path = ''
as $$
  select i.code from public.invitations i join public.employments e on e.id = i.employment_id
  where e.id = p_employment_id and e.owner_id = auth.uid() and i.status = 'pending'
$$;

-- ---------------------------------------------------------------------------
-- cancel_invitation: the helper is not linked yet, so there is nobody to notify.
-- ---------------------------------------------------------------------------
create or replace function public.cancel_invitation(p_employment_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_emp public.employments;
  v_inv public.invitations;
begin
  if v_uid is null then perform private.raise_error('not_authenticated'); end if;
  select * into v_emp from public.employments where id = p_employment_id for update;
  if v_emp.id is null or v_emp.owner_id <> v_uid then perform private.raise_error('not_found'); end if;
  if v_emp.status <> 'invited' then perform private.raise_error('invitation_not_pending'); end if;

  update public.invitations set status = 'cancelled' where employment_id = v_emp.id and status = 'pending'
    returning * into v_inv;
  update public.employments set status = 'cancelled' where id = v_emp.id;
  update public.agreements set status = 'withdrawn' where employment_id = v_emp.id and status = 'proposed';
  perform private.audit(v_emp.id, 'invitation', v_inv.id, 'cancelled', null, null);
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke execute on function
  public.create_employment_with_invite(text, text, public.work_type, text, date, bigint, smallint[], smallint),
  public.find_invitation(text), public.respond_invitation(text, boolean),
  public.renew_invitation_code(uuid), public.invitation_code(uuid),
  public.set_recovery_email(text), public.my_recovery_email()
from public, anon;
grant execute on function
  public.create_employment_with_invite(text, text, public.work_type, text, date, bigint, smallint[], smallint),
  public.find_invitation(text), public.respond_invitation(text, boolean),
  public.renew_invitation_code(uuid), public.invitation_code(uuid),
  public.set_recovery_email(text), public.my_recovery_email()
to authenticated;
revoke execute on function
  private.new_invite_code(), private.clean_code(text), private.check_invite_throttle(),
  private.invitation_by_code(text)
from public, anon, authenticated;
revoke execute on function public.recovery_email_for_reset(text) from public, anon, authenticated;
grant execute on function public.recovery_email_for_reset(text) to service_role;
revoke all on private.account_recovery, private.invite_attempts, private.reset_requests from public, anon, authenticated;

-- The phone is no longer a sign-in identity.
drop function private.current_phone();
