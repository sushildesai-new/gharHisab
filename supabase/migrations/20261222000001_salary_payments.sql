-- P4: salary, payments, advances, bonuses, settling a month, ending an employment.
-- The server calculates every amount (ver-1: never trust client money maths). The formula is
-- the same as src/domain/salary.ts: Σ(salary of each day) ÷ days in month, divided once,
-- rounded half-up to whole paise. Parity is checked by the T-cases in both test suites.

create type public.payment_method as enum ('cash', 'upi', 'bank_transfer', 'other');
create type public.payment_kind as enum ('salary', 'advance');
create type public.payment_status as enum ('recorded', 'reversed');
create type public.period_status as enum ('open', 'settled');
create type public.adjustment_status as enum ('active', 'removed');

create table public.salary_periods (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references public.employments (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  status public.period_status not null default 'open',
  settled_at timestamptz,
  settled_by uuid references public.profiles (id),
  snapshot jsonb,
  created_at timestamptz not null default now(),
  unique (employment_id, month),
  constraint settled_fields check ((status = 'settled') = (snapshot is not null and settled_at is not null))
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references public.employments (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000),
  paid_on date not null,
  method public.payment_method not null,
  kind public.payment_kind not null default 'salary',
  note text check (note is null or char_length(note) <= 300),
  status public.payment_status not null default 'recorded',
  reversal_reason text check (reversal_reason is null or char_length(reversal_reason) <= 300),
  reversed_at timestamptz,
  recorded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint reversal_fields check ((status = 'reversed') = (reversal_reason is not null))
);
create index payments_employment_month_idx on public.payments (employment_id, month);

create table public.salary_adjustments (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references public.employments (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  kind text not null default 'bonus' check (kind = 'bonus'),
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000),
  note text not null check (char_length(btrim(note)) between 1 and 300),
  status public.adjustment_status not null default 'active',
  created_by uuid not null references public.profiles (id),
  removed_at timestamptz,
  created_at timestamptz not null default now()
);
create index adjustments_employment_month_idx on public.salary_adjustments (employment_id, month);

-- ---------------------------------------------------------------------------
-- RLS: both parties read; all writes through the functions below.
-- ---------------------------------------------------------------------------
alter table public.salary_periods enable row level security;
alter table public.payments enable row level security;
alter table public.salary_adjustments enable row level security;
revoke all on public.salary_periods, public.payments, public.salary_adjustments from anon, authenticated;
grant select on public.salary_periods, public.payments, public.salary_adjustments to authenticated;
create policy periods_select_party on public.salary_periods
  for select to authenticated using (private.is_party(employment_id));
create policy payments_select_party on public.payments
  for select to authenticated using (private.is_party(employment_id));
create policy adjustments_select_party on public.salary_adjustments
  for select to authenticated using (private.is_party(employment_id));

-- ---------------------------------------------------------------------------
-- A settled month is closed: no attendance, payment or bonus in it can change (D5).
-- Enforced by triggers so every write path is covered.
-- ---------------------------------------------------------------------------
create function private.is_settled(emp uuid, d date) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.salary_periods
                 where employment_id = emp and month = date_trunc('month', d)::date and status = 'settled')
$$;

create function private.guard_settled() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_new date;
  v_old date;
begin
  if tg_table_name = 'attendance_exceptions' then
    v_new := new.work_date;
    v_old := case when tg_op = 'UPDATE' then old.work_date end;
  else
    v_new := new.month;
    v_old := case when tg_op = 'UPDATE' then old.month end;
  end if;
  if private.is_settled(new.employment_id, v_new) or (v_old is not null and private.is_settled(new.employment_id, v_old)) then
    perform private.raise_error('month_settled');
  end if;
  return new;
end $$;

create trigger attendance_guard_settled before insert or update on public.attendance_exceptions
  for each row execute function private.guard_settled();
create trigger payments_guard_settled before insert or update on public.payments
  for each row execute function private.guard_settled();
create trigger adjustments_guard_settled before insert or update on public.salary_adjustments
  for each row execute function private.guard_settled();

-- ---------------------------------------------------------------------------
-- The salary engine (mirror of src/domain/salary.ts)
-- ---------------------------------------------------------------------------

-- n / d rounded half-up (away from zero for negatives), d > 0.
create function private.div_round(n bigint, d bigint) returns bigint
language sql immutable
set search_path = ''
as $$ select case when n >= 0 then (2 * n + d) / (2 * d) else -((-2 * n + d) / (2 * d)) end $$;

-- One month, given the credit carried in. end_override previews an end date (D3).
create function private.salary_core(emp uuid, m date, credit bigint, end_override date, as_of date)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  e public.employments;
  v_last date := (m + interval '1 month' - interval '1 day')::date;
  n bigint := extract(day from (m + interval '1 month' - interval '1 day'))::bigint;
  v_end date;
  r record;
  exp_u bigint := 0; ded_u bigint := 0; prov_u bigint := 0; earn_u bigint := 0; ded_u_today bigint := 0;
  v_active int := 0; v_absent int := 0; v_review int := 0; v_leave int := 0; v_offs int := 0;
  v_paid bigint; v_advance bigint; v_bonus bigint;
  v_expected bigint; v_ded bigint; v_payable bigint; v_earned bigint; v_balance bigint;
begin
  select * into e from public.employments where id = emp;
  v_end := coalesce(end_override, e.end_date);

  for r in
    select g::date as d, ag.monthly_salary_paise as sal, ag.weekly_off_days as offs, x.kind, x.state
    from generate_series(m, v_last, interval '1 day') g
    join lateral (
      select a.monthly_salary_paise, a.weekly_off_days from public.agreements a
      where a.employment_id = emp and a.status = 'active' and a.effective_from <= g::date
      order by a.effective_from desc, a.version desc limit 1
    ) ag on true
    left join public.attendance_exceptions x
      on x.employment_id = emp and x.work_date = g::date and x.state <> 'voided'
    where g::date >= e.start_date and (v_end is null or g::date <= v_end)
  loop
    v_active := v_active + 1;
    exp_u := exp_u + r.sal;
    if r.d <= as_of then earn_u := earn_u + r.sal; end if;
    -- A weekly off is always paid, whatever is recorded on it (D4).
    continue when extract(dow from r.d)::smallint = any (r.offs);
    if r.kind = 'absent' and r.state in ('recorded', 'resolved_absent') then
      v_absent := v_absent + 1;
      ded_u := ded_u + r.sal;
      if r.d <= as_of then ded_u_today := ded_u_today + r.sal; end if;
    elsif r.kind = 'absent' and r.state = 'disputed' then
      v_review := v_review + 1;
      prov_u := prov_u + r.sal;
    elsif r.kind = 'leave' then
      v_leave := v_leave + 1;
    elsif r.kind = 'owner_day_off' then
      v_offs := v_offs + 1;
    end if;
  end loop;

  select coalesce(sum(amount_paise), 0), coalesce(sum(amount_paise) filter (where kind = 'advance'), 0)
    into v_paid, v_advance
    from public.payments where employment_id = emp and month = m and status = 'recorded';
  select coalesce(sum(amount_paise), 0) into v_bonus
    from public.salary_adjustments where employment_id = emp and month = m and status = 'active';

  v_expected := private.div_round(exp_u, n);
  v_ded := private.div_round(ded_u, n);
  v_payable := v_expected - v_ded + v_bonus;
  v_earned := private.div_round(earn_u, n) - private.div_round(ded_u_today, n) + v_bonus;
  v_balance := v_payable - v_paid - credit;

  return jsonb_build_object(
    'month', to_char(m, 'YYYY-MM'),
    'days_in_month', n,
    'active_days', v_active,
    'expected_paise', v_expected,
    'deductions_paise', v_ded,
    'absent_days', v_absent,
    'provisional_paise', private.div_round(prov_u, n),
    'under_review_days', v_review,
    'leave_days', v_leave,
    'owner_days_off', v_offs,
    'bonus_paise', v_bonus,
    'payable_paise', v_payable,
    'earned_to_date_paise', v_earned,
    'paid_paise', v_paid,
    'advance_paise', v_advance,
    'credit_paise', credit,
    'balance_paise', v_balance,
    'pending_paise', greatest(v_balance, 0),
    'overpaid_paise', greatest(-v_balance, 0),
    'end_date', v_end
  );
end $$;

-- A month with the overpayment credit carried through every month since the last settled one.
-- Also reports what is still unpaid in those earlier open months.
create function private.salary_summary(emp uuid, m date, end_override date default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  e public.employments;
  v_cur date;
  v_credit bigint := 0;
  v_earlier bigint := 0;
  v_s jsonb;
  v_last public.salary_periods;
begin
  select * into e from public.employments where id = emp;
  select * into v_last from public.salary_periods
   where employment_id = emp and status = 'settled' and month < m order by month desc limit 1;
  if v_last.id is not null then
    v_credit := (v_last.snapshot ->> 'overpaid_paise')::bigint;
    v_cur := (v_last.month + interval '1 month')::date;
  else
    v_cur := date_trunc('month', e.start_date)::date;
  end if;
  while v_cur < m loop
    v_s := private.salary_core(emp, v_cur, v_credit, null, private.today());
    v_credit := (v_s ->> 'overpaid_paise')::bigint;
    v_earlier := v_earlier + (v_s ->> 'pending_paise')::bigint;
    v_cur := (v_cur + interval '1 month')::date;
  end loop;
  return private.salary_core(emp, m, v_credit, end_override, private.today())
         || jsonb_build_object('earlier_pending_paise', v_earlier);
end $$;

-- Why a month cannot be settled yet (null = it can).
create function private.settle_blocker(emp uuid, m date, summary jsonb) returns text
language sql stable security definer
set search_path = ''
as $$
  select case
    when m >= date_trunc('month', private.today())::date
         and not exists (select 1 from public.employments e where e.id = emp and e.end_date is not null
                         and e.end_date < (m + interval '1 month')::date and e.end_date < private.today())
      then 'month_not_over'
    when exists (select 1 from generate_series(
                   (select date_trunc('month', start_date)::date from public.employments where id = emp),
                   (m - interval '1 month')::date, interval '1 month') g
                 where not private.is_settled(emp, g::date))
      then 'earlier_month_open'
    when exists (select 1 from public.attendance_exceptions
                 where employment_id = emp and state = 'disputed'
                   and work_date >= m and work_date < (m + interval '1 month')::date)
      then 'open_concerns'
    when exists (select 1 from public.leave_requests
                 where employment_id = emp and status = 'pending'
                   and start_date < (m + interval '1 month')::date and end_date >= m)
      then 'pending_leave'
    when (summary ->> 'pending_paise')::bigint > 0 then 'still_to_pay'
  end
$$;

-- Settled months answer from their snapshot; open months are worked out now.
create function private.salary_for(emp uuid, m date) returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_p public.salary_periods;
  v_s jsonb;
begin
  select * into v_p from public.salary_periods where employment_id = emp and month = m and status = 'settled';
  if v_p.id is not null then
    return v_p.snapshot || jsonb_build_object('status', 'settled', 'settled_at', v_p.settled_at, 'settle_blocker', null);
  end if;
  v_s := private.salary_summary(emp, m);
  return v_s || jsonb_build_object('status', 'open', 'settled_at', null,
                                   'settle_blocker', private.settle_blocker(emp, m, v_s));
end $$;

-- ---------------------------------------------------------------------------
-- Reading
-- ---------------------------------------------------------------------------
create function public.get_salary(p_employment_id uuid, p_month date) returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  if not private.is_party(p_employment_id) then perform private.raise_error('not_found'); end if;
  return private.salary_for(p_employment_id, date_trunc('month', p_month)::date);
end $$;

-- One month for every employment I am part of that was running in it (homes and totals).
create function public.my_salary_overview(p_month date)
returns table (employment_id uuid, my_role public.app_view, summary jsonb)
language sql stable security definer
set search_path = ''
as $$
  select e.id,
         case when e.owner_id = auth.uid() then 'owner' else 'helper' end::public.app_view,
         private.salary_for(e.id, date_trunc('month', p_month)::date)
  from public.employments e
  where (e.owner_id = auth.uid() or e.helper_id = auth.uid())
    and e.status in ('active', 'ended')
    and e.start_date < (date_trunc('month', p_month) + interval '1 month')::date
    and (e.end_date is null or e.end_date >= date_trunc('month', p_month)::date)
$$;

-- ---------------------------------------------------------------------------
-- Owner actions
-- ---------------------------------------------------------------------------

-- The owner's employment for money actions: active, or ended (to pay the final month).
create function private.owner_employment(emp uuid) returns public.employments
language plpgsql stable security definer
set search_path = ''
as $$
declare v public.employments;
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  select * into v from public.employments where id = emp;
  if v.id is null or v.owner_id <> auth.uid() then perform private.raise_error('not_found'); end if;
  if v.status not in ('active', 'ended') then perform private.raise_error('employment_not_active'); end if;
  return v;
end $$;

-- Months that can take a payment or bonus: from the start month to this month (or the end month).
create function private.require_pay_month(v public.employments, m date) returns void
language plpgsql stable
set search_path = ''
as $$
begin
  if m < date_trunc('month', v.start_date)::date
     or m > date_trunc('month', private.today())::date
     or (v.end_date is not null and m > date_trunc('month', v.end_date)::date) then
    perform private.raise_error('invalid_month');
  end if;
end $$;

create function public.record_payment(
  p_employment_id uuid, p_month date, p_amount_paise bigint, p_paid_on date,
  p_method public.payment_method, p_kind public.payment_kind, p_note text
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.employments := private.owner_employment(p_employment_id);
  m date := date_trunc('month', p_month)::date;
  v_id uuid;
begin
  perform private.require_pay_month(v, m);
  if p_amount_paise is null or p_amount_paise <= 0 or p_amount_paise > 100000000 then
    perform private.raise_error('invalid_amount');
  end if;
  if p_paid_on is null or p_paid_on > private.today() or p_paid_on < private.today() - 400 then
    perform private.raise_error('invalid_paid_on');
  end if;
  if p_method is null or p_kind is null then perform private.raise_error('invalid_request'); end if;
  -- An advance is money given before the month's salary is due: only for the month that is running.
  if p_kind = 'advance' and m <> date_trunc('month', private.today())::date then
    perform private.raise_error('advance_current_month_only');
  end if;

  insert into public.payments (employment_id, month, amount_paise, paid_on, method, kind, note, recorded_by)
  values (v.id, m, p_amount_paise, p_paid_on, p_method, p_kind, nullif(btrim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_id;

  perform private.notify(v.helper_id, 'payment_recorded',
    jsonb_build_object('amount', p_amount_paise, 'month', m, 'kind', p_kind), v.id, 'payment', v_id);
  perform private.audit(v.id, 'payment', v_id, 'recorded', null,
    jsonb_build_object('amount', p_amount_paise, 'month', m, 'kind', p_kind, 'method', p_method, 'paid_on', p_paid_on));
  return v_id;
end $$;

create function public.reverse_payment(p_payment_id uuid, p_reason text) returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  p public.payments;
  v public.employments;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into p from public.payments where id = p_payment_id for update;
  if p.id is null then perform private.raise_error('not_found'); end if;
  v := private.owner_employment(p.employment_id);
  if p.status <> 'recorded' then perform private.raise_error('payment_already_reversed'); end if;
  if v_reason is null then perform private.raise_error('note_required'); end if;

  update public.payments set status = 'reversed', reversal_reason = v_reason, reversed_at = now() where id = p.id;
  perform private.notify(v.helper_id, 'payment_reversed',
    jsonb_build_object('amount', p.amount_paise, 'month', p.month), v.id, 'payment', p.id);
  perform private.audit(v.id, 'payment', p.id, 'reversed', null, jsonb_build_object('reason', v_reason));
end $$;

create function public.add_bonus(p_employment_id uuid, p_month date, p_amount_paise bigint, p_note text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.employments := private.owner_employment(p_employment_id);
  m date := date_trunc('month', p_month)::date;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_id uuid;
begin
  perform private.require_pay_month(v, m);
  if p_amount_paise is null or p_amount_paise <= 0 or p_amount_paise > 100000000 then
    perform private.raise_error('invalid_amount');
  end if;
  if v_note is null then perform private.raise_error('note_required'); end if;

  insert into public.salary_adjustments (employment_id, month, amount_paise, note, created_by)
  values (v.id, m, p_amount_paise, v_note, auth.uid())
  returning id into v_id;

  perform private.notify(v.helper_id, 'bonus_added',
    jsonb_build_object('amount', p_amount_paise, 'month', m), v.id, 'salary', v_id);
  perform private.audit(v.id, 'bonus', v_id, 'added', null, jsonb_build_object('amount', p_amount_paise, 'month', m));
  return v_id;
end $$;

create function public.remove_bonus(p_bonus_id uuid) returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  b public.salary_adjustments;
  v public.employments;
begin
  select * into b from public.salary_adjustments where id = p_bonus_id for update;
  if b.id is null or b.status <> 'active' then perform private.raise_error('not_found'); end if;
  v := private.owner_employment(b.employment_id);
  update public.salary_adjustments set status = 'removed', removed_at = now() where id = b.id;
  perform private.audit(v.id, 'bonus', b.id, 'removed', null, null);
end $$;

-- Close a month: freeze the numbers. Safe to call twice (T26).
create function public.settle_month(p_employment_id uuid, p_month date) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.employments := private.owner_employment(p_employment_id);
  m date := date_trunc('month', p_month)::date;
  v_s jsonb;
  v_blocker text;
  v_p public.salary_periods;
begin
  perform pg_advisory_xact_lock(hashtext(v.id::text || m::text));
  select * into v_p from public.salary_periods where employment_id = v.id and month = m;
  if v_p.status = 'settled' then return private.salary_for(v.id, m); end if;
  if m < date_trunc('month', v.start_date)::date then perform private.raise_error('invalid_month'); end if;

  v_s := private.salary_summary(v.id, m);
  v_blocker := private.settle_blocker(v.id, m, v_s);
  if v_blocker is not null then perform private.raise_error(v_blocker); end if;

  insert into public.salary_periods (employment_id, month, status, settled_at, settled_by, snapshot)
  values (v.id, m, 'settled', now(), auth.uid(), v_s)
  on conflict (employment_id, month) do update
    set status = 'settled', settled_at = now(), settled_by = auth.uid(), snapshot = excluded.snapshot;

  perform private.notify(v.helper_id, 'month_settled',
    jsonb_build_object('month', m, 'paid', (v_s ->> 'paid_paise')::bigint), v.id, 'salary', v.id);
  perform private.audit(v.id, 'salary_period', v.id, 'settled', null, v_s);
  return private.salary_for(v.id, m);
end $$;

-- ---------------------------------------------------------------------------
-- Ending an employment (D3): preview first, then confirm with the same date.
-- ---------------------------------------------------------------------------
create function public.end_employment(p_employment_id uuid, p_last_day date, p_confirm boolean)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.employments;
  m date := date_trunc('month', p_last_day)::date;
  v_preview jsonb;
  v_is_owner boolean;
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  select * into v from public.employments where id = p_employment_id for update;
  if v.id is null or not (v.owner_id = auth.uid() or v.helper_id = auth.uid()) then
    perform private.raise_error('not_found');
  end if;
  if v.status <> 'active' then perform private.raise_error('employment_not_active'); end if;
  if p_last_day is null or p_last_day < v.start_date
     or p_last_day < (date_trunc('month', private.today()) - interval '1 month')::date
     or p_last_day > private.today() + 60 then
    perform private.raise_error('invalid_end_date');
  end if;
  if private.is_settled(v.id, p_last_day) then perform private.raise_error('month_settled'); end if;

  v_preview := private.salary_summary(v.id, m, p_last_day);
  if not coalesce(p_confirm, false) then return v_preview; end if;

  v_is_owner := v.owner_id = auth.uid();
  update public.employments set status = 'ended', end_date = p_last_day, updated_at = now() where id = v.id;
  update public.attendance_exceptions set state = 'voided', voided_by = auth.uid(), voided_at = now()
   where employment_id = v.id and work_date > p_last_day and state <> 'voided';
  update public.leave_requests set status = 'cancelled'
   where employment_id = v.id and status in ('pending', 'approved') and start_date > p_last_day;
  update public.agreements set status = 'withdrawn' where employment_id = v.id and status = 'proposed';

  perform private.notify(case when v_is_owner then v.helper_id else v.owner_id end, 'employment_ended',
    jsonb_build_object('date', p_last_day, 'helper_name', v.helper_display_name), v.id, 'employment', v.id);
  perform private.audit(v.id, 'employment', v.id, 'ended', null,
    jsonb_build_object('last_day', p_last_day, 'final', v_preview));
  return v_preview;
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke execute on function
  public.get_salary(uuid, date),
  public.my_salary_overview(date),
  public.record_payment(uuid, date, bigint, date, public.payment_method, public.payment_kind, text),
  public.reverse_payment(uuid, text),
  public.add_bonus(uuid, date, bigint, text),
  public.remove_bonus(uuid),
  public.settle_month(uuid, date),
  public.end_employment(uuid, date, boolean)
from public, anon;
grant execute on function
  public.get_salary(uuid, date),
  public.my_salary_overview(date),
  public.record_payment(uuid, date, bigint, date, public.payment_method, public.payment_kind, text),
  public.reverse_payment(uuid, text),
  public.add_bonus(uuid, date, bigint, text),
  public.remove_bonus(uuid),
  public.settle_month(uuid, date),
  public.end_employment(uuid, date, boolean)
to authenticated;
revoke execute on function
  private.is_settled(uuid, date), private.div_round(bigint, bigint),
  private.salary_core(uuid, date, bigint, date, date), private.salary_summary(uuid, date, date),
  private.settle_blocker(uuid, date, jsonb), private.salary_for(uuid, date),
  private.owner_employment(uuid), private.require_pay_month(public.employments, date)
from public, anon, authenticated;
