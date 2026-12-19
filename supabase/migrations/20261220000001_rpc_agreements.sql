-- P2: changing an agreement (rule D6). The owner proposes a new version with an effective date;
-- it takes effect only when the helper accepts. Until then the current version stays in force.
--
-- Timeline model: every accepted version stays 'active' and applies from its effective_from
-- until the next active version starts. Accepting a version that starts on or before an
-- already-accepted *later* version replaces that later one ('superseded').
-- Effective dates: from the 1st of the current month (India time). Earlier months are not
-- changed, because they may already be paid. Once months can be settled (P4), the previous
-- unsettled month can be allowed too.

create function private.validate_terms(
  p_salary bigint, p_offs smallint[], p_pay_day smallint
) returns smallint[]
language plpgsql
set search_path = ''
as $$
declare v_offs smallint[];
begin
  if p_salary is null or p_salary not between 100 and 100000000 then perform private.raise_error('invalid_salary'); end if;
  if p_pay_day is null or p_pay_day not between 1 and 31 then perform private.raise_error('invalid_payment_day'); end if;
  select coalesce(array_agg(distinct d order by d), '{}') into v_offs from unnest(coalesce(p_offs, '{}')) d;
  if not (v_offs <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]) or cardinality(v_offs) > 6 then
    perform private.raise_error('invalid_weekly_off');
  end if;
  return v_offs;
end $$;

-- ---------------------------------------------------------------------------
-- propose_agreement (owner)
-- ---------------------------------------------------------------------------
create function public.propose_agreement(
  p_employment_id uuid,
  p_monthly_salary_paise bigint,
  p_weekly_off_days smallint[],
  p_payment_due_day smallint,
  p_effective_from date
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.today();
  v_emp public.employments;
  v_offs smallint[];
  v_current public.agreements;
  v_old public.agreements;
  v_id uuid;
begin
  if v_uid is null then perform private.raise_error('not_authenticated'); end if;
  select * into v_emp from public.employments where id = p_employment_id for update;
  if v_emp.id is null or v_emp.owner_id <> v_uid then perform private.raise_error('not_found'); end if;
  if v_emp.status <> 'active' then perform private.raise_error('employment_not_active'); end if;

  v_offs := private.validate_terms(p_monthly_salary_paise, p_weekly_off_days, p_payment_due_day);
  if p_effective_from is null
     or p_effective_from < date_trunc('month', v_today)::date
     or p_effective_from < v_emp.start_date
     or p_effective_from > v_today + 365
     or (v_emp.end_date is not null and p_effective_from > v_emp.end_date) then
    perform private.raise_error('invalid_effective_date');
  end if;

  -- Must actually change something compared with the terms in force on that date.
  select * into v_current from public.agreements
   where employment_id = v_emp.id and status = 'active' and effective_from <= p_effective_from
   order by effective_from desc limit 1;
  if v_current.id is not null
     and v_current.monthly_salary_paise = p_monthly_salary_paise
     and v_current.weekly_off_days = v_offs
     and v_current.payment_due_day = p_payment_due_day then
    perform private.raise_error('no_change');
  end if;

  -- Only one open proposal at a time: a new one replaces the old.
  for v_old in select * from public.agreements where employment_id = v_emp.id and status = 'proposed' loop
    update public.agreements set status = 'withdrawn' where id = v_old.id;
    perform private.audit(v_emp.id, 'agreement', v_old.id, 'withdrawn', null, null);
  end loop;

  insert into public.agreements
    (employment_id, version, monthly_salary_paise, weekly_off_days, payment_due_day, effective_from,
     status, proposed_by, owner_ack_at)
  values (v_emp.id,
          (select coalesce(max(version), 0) + 1 from public.agreements where employment_id = v_emp.id),
          p_monthly_salary_paise, v_offs, p_payment_due_day, p_effective_from, 'proposed', v_uid, now())
  returning id into v_id;

  perform private.notify(v_emp.helper_id, 'agreement_proposed',
    jsonb_build_object('effective_from', p_effective_from), v_emp.id, 'agreement', v_id);
  perform private.audit(v_emp.id, 'agreement', v_id, 'proposed',
    case when v_current.id is null then null else jsonb_build_object(
      'monthly_salary_paise', v_current.monthly_salary_paise, 'weekly_off_days', v_current.weekly_off_days,
      'payment_due_day', v_current.payment_due_day) end,
    jsonb_build_object('monthly_salary_paise', p_monthly_salary_paise, 'weekly_off_days', v_offs,
      'payment_due_day', p_payment_due_day, 'effective_from', p_effective_from));
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- respond_agreement (helper)
-- ---------------------------------------------------------------------------
create function public.respond_agreement(p_agreement_id uuid, p_accept boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ag public.agreements;
  v_emp public.employments;
begin
  if v_uid is null then perform private.raise_error('not_authenticated'); end if;
  if p_accept is null then perform private.raise_error('invalid_request'); end if;
  select * into v_ag from public.agreements where id = p_agreement_id for update;
  if v_ag.id is null then perform private.raise_error('not_found'); end if;
  select * into v_emp from public.employments where id = v_ag.employment_id for update;
  if v_emp.helper_id is distinct from v_uid then perform private.raise_error('not_found'); end if;
  if v_ag.status <> 'proposed' or v_ag.version = 1 then perform private.raise_error('agreement_not_pending'); end if;
  if v_emp.status <> 'active' then perform private.raise_error('employment_not_active'); end if;

  if not p_accept then
    update public.agreements set status = 'declined' where id = v_ag.id;
    perform private.notify(v_emp.owner_id, 'agreement_declined',
      jsonb_build_object('helper_name', v_emp.helper_display_name), v_emp.id, 'agreement', v_ag.id);
    perform private.audit(v_emp.id, 'agreement', v_ag.id, 'declined', null, null);
    return;
  end if;

  -- Accepted too late: the start date is now in an earlier month, which we do not change.
  if v_ag.effective_from < date_trunc('month', private.today())::date then
    perform private.raise_error('proposal_expired');
  end if;

  update public.agreements set status = 'superseded'
   where employment_id = v_emp.id and status = 'active' and effective_from >= v_ag.effective_from;
  update public.agreements set status = 'active', helper_ack_at = now() where id = v_ag.id;

  perform private.notify(v_emp.owner_id, 'agreement_accepted',
    jsonb_build_object('helper_name', v_emp.helper_display_name, 'effective_from', v_ag.effective_from),
    v_emp.id, 'agreement', v_ag.id);
  perform private.audit(v_emp.id, 'agreement', v_ag.id, 'accepted', null, null);
end $$;

-- ---------------------------------------------------------------------------
-- withdraw_agreement (owner): take back a proposal the helper has not answered.
-- ---------------------------------------------------------------------------
create function public.withdraw_agreement(p_agreement_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ag public.agreements;
  v_emp public.employments;
begin
  if v_uid is null then perform private.raise_error('not_authenticated'); end if;
  select * into v_ag from public.agreements where id = p_agreement_id for update;
  if v_ag.id is null then perform private.raise_error('not_found'); end if;
  select * into v_emp from public.employments where id = v_ag.employment_id;
  if v_emp.owner_id <> v_uid then perform private.raise_error('not_found'); end if;
  if v_ag.status <> 'proposed' or v_ag.version = 1 then perform private.raise_error('agreement_not_pending'); end if;

  update public.agreements set status = 'withdrawn' where id = v_ag.id;
  perform private.notify(v_emp.helper_id, 'agreement_withdrawn', '{}'::jsonb, v_emp.id, 'agreement', v_ag.id);
  perform private.audit(v_emp.id, 'agreement', v_ag.id, 'withdrawn', null, null);
end $$;

revoke execute on function
  public.propose_agreement(uuid, bigint, smallint[], smallint, date),
  public.respond_agreement(uuid, boolean),
  public.withdraw_agreement(uuid)
from public, anon;
grant execute on function
  public.propose_agreement(uuid, bigint, smallint[], smallint, date),
  public.respond_agreement(uuid, boolean),
  public.withdraw_agreement(uuid)
to authenticated;
revoke execute on function private.validate_terms(bigint, smallint[], smallint) from public, anon, authenticated;
