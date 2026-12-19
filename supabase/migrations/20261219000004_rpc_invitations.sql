-- P1 RPC functions: invite a helper, see/accept/decline/cancel invitations, list my employments.
-- Errors are raised with a short code as the message (e.g. 'invalid_phone'); the app maps
-- these codes to translated text.

-- ---------------------------------------------------------------------------
-- create_employment_with_invite
-- Owner adds a helper: creates the employment, agreement v1 (proposed, owner-acknowledged)
-- and a pending invitation. The result is the same whether or not the phone number already
-- has an account, so owners cannot use this to find out who is registered.
-- ---------------------------------------------------------------------------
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
  v_my_phone text := private.current_phone();
  v_today date := private.today();
  v_household uuid;
  v_employment uuid;
  v_agreement uuid;
  v_invitation uuid;
  v_helper uuid;
  v_name text := btrim(coalesce(p_helper_name, ''));
  v_other text := nullif(btrim(coalesce(p_work_type_other, '')), '');
  v_offs smallint[];
begin
  if v_uid is null or v_my_phone is null then perform private.raise_error('not_authenticated'); end if;
  if char_length(v_name) not between 1 and 80 then perform private.raise_error('invalid_name'); end if;
  if not private.is_valid_phone(p_helper_phone) then perform private.raise_error('invalid_phone'); end if;
  if p_helper_phone = v_my_phone then perform private.raise_error('cannot_invite_self'); end if;
  if p_work_type = 'other' and v_other is null then perform private.raise_error('work_type_other_required'); end if;
  if p_work_type <> 'other' then v_other := null; end if;
  -- Start no earlier than the 1st of last month (rule D5 edit window) and at most 90 days ahead.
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

  -- Spam/probing guard: at most 20 invitations per owner per day.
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
    values (v_household, v_uid, p_helper_phone, v_name, p_work_type, v_other, p_start_date)
    returning id into v_employment;
  exception when unique_violation then
    perform private.raise_error('already_added');
  end;

  insert into public.agreements
    (employment_id, version, monthly_salary_paise, weekly_off_days, payment_due_day, effective_from,
     status, proposed_by, owner_ack_at)
  values (v_employment, 1, p_monthly_salary_paise, v_offs, p_payment_due_day, p_start_date,
          'proposed', v_uid, now())
  returning id into v_agreement;

  insert into public.invitations (employment_id, phone, expires_at, created_by)
  values (v_employment, p_helper_phone, now() + interval '30 days', v_uid)
  returning id into v_invitation;

  -- If the helper already has an account, tell them in the app. The owner is not told either way.
  select id into v_helper from public.profiles where phone = p_helper_phone;
  if v_helper is not null and v_helper <> v_uid then
    perform private.notify(v_helper, 'invitation_received', '{}'::jsonb, null, 'invitation', v_invitation);
  end if;

  perform private.audit(v_employment, 'employment', v_employment, 'created', null,
    jsonb_build_object('work_type', p_work_type, 'start_date', p_start_date,
                       'monthly_salary_paise', p_monthly_salary_paise));

  return jsonb_build_object('employment_id', v_employment, 'invitation_id', v_invitation);
end $$;

-- ---------------------------------------------------------------------------
-- my_pending_invitations: invitations sent to the caller's verified phone.
-- ---------------------------------------------------------------------------
create function public.my_pending_invitations()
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
  expires_at timestamptz,
  created_at timestamptz
)
language sql stable security definer
set search_path = ''
as $$
  select i.id, e.id, coalesce(op.full_name, ''), h.name, e.work_type, e.work_type_other, e.start_date,
         a.monthly_salary_paise, a.weekly_off_days, a.payment_due_day, i.expires_at, i.created_at
  from public.invitations i
  join public.employments e on e.id = i.employment_id
  join public.households h on h.id = e.household_id
  join public.profiles op on op.id = e.owner_id
  join public.agreements a on a.employment_id = e.id and a.version = 1
  where i.phone = private.current_phone()
    and i.status = 'pending'
    and i.expires_at > now()
    and e.owner_id <> auth.uid()
  order by i.created_at desc
$$;

-- ---------------------------------------------------------------------------
-- respond_invitation: the invited helper accepts or declines.
-- ---------------------------------------------------------------------------
create function public.respond_invitation(p_invitation_id uuid, p_accept boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := private.current_phone();
  v_inv public.invitations;
  v_emp public.employments;
begin
  if v_uid is null or v_phone is null then perform private.raise_error('not_authenticated'); end if;
  if p_accept is null then perform private.raise_error('invalid_request'); end if;

  select * into v_inv from public.invitations where id = p_invitation_id for update;
  -- Same error whether the invitation does not exist or belongs to someone else.
  if v_inv.id is null or v_inv.phone <> v_phone then perform private.raise_error('invitation_not_found'); end if;
  if v_inv.status <> 'pending' then perform private.raise_error('invitation_not_pending'); end if;
  if v_inv.expires_at <= now() then perform private.raise_error('invitation_expired'); end if;

  select * into v_emp from public.employments where id = v_inv.employment_id for update;
  if v_emp.owner_id = v_uid then perform private.raise_error('invitation_not_found'); end if;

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
end $$;

-- ---------------------------------------------------------------------------
-- cancel_invitation: the owner withdraws an invitation that has not been answered.
-- ---------------------------------------------------------------------------
create function public.cancel_invitation(p_employment_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_emp public.employments;
  v_inv public.invitations;
  v_helper uuid;
begin
  if v_uid is null then perform private.raise_error('not_authenticated'); end if;
  select * into v_emp from public.employments where id = p_employment_id for update;
  if v_emp.id is null or v_emp.owner_id <> v_uid then perform private.raise_error('not_found'); end if;
  if v_emp.status <> 'invited' then perform private.raise_error('invitation_not_pending'); end if;

  update public.invitations set status = 'cancelled' where employment_id = v_emp.id and status = 'pending'
    returning * into v_inv;
  update public.employments set status = 'cancelled' where id = v_emp.id;
  update public.agreements set status = 'withdrawn' where employment_id = v_emp.id and status = 'proposed';

  select id into v_helper from public.profiles where phone = v_emp.helper_phone;
  if v_helper is not null then
    perform private.notify(v_helper, 'invitation_cancelled', '{}'::jsonb, null, 'invitation', v_inv.id);
  end if;
  perform private.audit(v_emp.id, 'invitation', v_inv.id, 'cancelled', null, null);
end $$;

-- ---------------------------------------------------------------------------
-- my_employments: every employment the caller is part of, from their point of view.
-- Owners see the name they gave the helper; helpers see the owner's name and household.
-- Neither side sees anything about the other's other employments.
-- ---------------------------------------------------------------------------
create function public.my_employments()
returns table (
  employment_id uuid,
  my_role public.app_view,
  status public.employment_status,
  counterpart_name text,
  household_name text,
  helper_phone text,
  work_type public.work_type,
  work_type_other text,
  start_date date,
  end_date date,
  agreement_id uuid,
  agreement_status public.agreement_status,
  monthly_salary_paise bigint,
  weekly_off_days smallint[],
  payment_due_day smallint,
  created_at timestamptz
)
language sql stable security definer
set search_path = ''
as $$
  select e.id,
         case when e.owner_id = auth.uid() then 'owner' else 'helper' end::public.app_view,
         e.status,
         case when e.owner_id = auth.uid() then e.helper_display_name else coalesce(op.full_name, '') end,
         h.name,
         case when e.owner_id = auth.uid() then e.helper_phone end,
         e.work_type, e.work_type_other, e.start_date, e.end_date,
         a.id, a.status, a.monthly_salary_paise, a.weekly_off_days, a.payment_due_day,
         e.created_at
  from public.employments e
  join public.households h on h.id = e.household_id
  join public.profiles op on op.id = e.owner_id
  -- Current terms: the latest active version in force today; for invitations, the proposed v1.
  left join lateral (
    select ag.* from public.agreements ag
    where ag.employment_id = e.id
      and (ag.status = 'active' and ag.effective_from <= greatest(private.today(), e.start_date)
           or (e.status = 'invited' and ag.version = 1))
    order by ag.effective_from desc, ag.version desc
    limit 1
  ) a on true
  where (e.owner_id = auth.uid() or e.helper_id = auth.uid())
    and e.status in ('invited', 'active', 'ended')
  order by e.created_at desc
$$;

-- ---------------------------------------------------------------------------
-- Grants: only signed-in users can call these.
-- ---------------------------------------------------------------------------
revoke execute on function
  public.create_employment_with_invite(text, text, public.work_type, text, date, bigint, smallint[], smallint),
  public.my_pending_invitations(),
  public.respond_invitation(uuid, boolean),
  public.cancel_invitation(uuid),
  public.my_employments()
from public, anon;

grant execute on function
  public.create_employment_with_invite(text, text, public.work_type, text, date, bigint, smallint[], smallint),
  public.my_pending_invitations(),
  public.respond_invitation(uuid, boolean),
  public.cancel_invitation(uuid),
  public.my_employments()
to authenticated;

-- Internal helpers are not callable from the API.
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_owner(uuid), private.is_party(uuid) to authenticated;
