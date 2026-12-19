-- P3: attendance exceptions, concerns and leave (plan-v1 §5, §6; rules D1, D4, D5).
-- Normal days are never stored: "worked" is assumed from the agreement schedule.
-- Only exceptions are stored: an absence, a day the owner did not need work (paid), or leave (paid).

create type public.exception_kind as enum ('absent', 'owner_day_off', 'leave');
create type public.exception_state as enum ('recorded', 'disputed', 'resolved_absent', 'resolved_present', 'voided');
create type public.concern_status as enum ('open', 'resolved');
create type public.concern_resolution as enum ('kept_absent', 'changed_to_present');
create type public.leave_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type public.leave_reason as enum ('personal', 'family', 'illness', 'other');

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references public.employments (id) on delete cascade,
  requested_by uuid not null references public.profiles (id),
  start_date date not null,
  end_date date not null,
  reason public.leave_reason not null,
  note text check (note is null or char_length(note) <= 300),
  status public.leave_status not null default 'pending',
  decided_by uuid references public.profiles (id),
  decided_at timestamptz,
  decision_note text check (decision_note is null or char_length(decision_note) <= 300),
  created_at timestamptz not null default now(),
  constraint leave_dates check (end_date >= start_date and end_date - start_date <= 60)
);
create index leave_requests_employment_idx on public.leave_requests (employment_id, start_date);

create table public.attendance_exceptions (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references public.employments (id) on delete cascade,
  work_date date not null,
  kind public.exception_kind not null,
  state public.exception_state not null default 'recorded',
  leave_request_id uuid references public.leave_requests (id),
  marked_by uuid not null references public.profiles (id),
  note text check (note is null or char_length(note) <= 300),
  voided_by uuid references public.profiles (id),
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exception_leave_link check ((kind = 'leave') = (leave_request_id is not null)),
  -- Only absences can be disputed or resolved.
  constraint exception_state_kind check (kind = 'absent' or state in ('recorded', 'voided'))
);
-- At most one live exception per employment and day. Voided rows stay for the audit trail.
create unique index attendance_one_per_day on public.attendance_exceptions (employment_id, work_date)
  where state <> 'voided';
create index attendance_employment_date_idx on public.attendance_exceptions (employment_id, work_date);

create trigger attendance_touch before update on public.attendance_exceptions
  for each row execute function private.touch_updated_at();

create table public.attendance_concerns (
  id uuid primary key default gen_random_uuid(),
  exception_id uuid not null references public.attendance_exceptions (id) on delete cascade,
  raised_by uuid not null references public.profiles (id),
  message text check (message is null or char_length(message) <= 300),
  status public.concern_status not null default 'open',
  resolution public.concern_resolution,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 300),
  resolved_by uuid references public.profiles (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint concern_resolved_fields check ((status = 'resolved') = (resolution is not null))
);
create unique index concerns_one_open on public.attendance_concerns (exception_id) where status = 'open';

-- ---------------------------------------------------------------------------
-- RLS: both parties can read; nobody writes directly.
-- ---------------------------------------------------------------------------
alter table public.leave_requests enable row level security;
alter table public.attendance_exceptions enable row level security;
alter table public.attendance_concerns enable row level security;
revoke all on public.leave_requests, public.attendance_exceptions, public.attendance_concerns from anon, authenticated;
grant select on public.leave_requests, public.attendance_exceptions, public.attendance_concerns to authenticated;

create policy leave_select_party on public.leave_requests
  for select to authenticated using (private.is_party(employment_id));
create policy attendance_select_party on public.attendance_exceptions
  for select to authenticated using (private.is_party(employment_id));
create policy concerns_select_party on public.attendance_concerns
  for select to authenticated using (
    exists (select 1 from public.attendance_exceptions x
            where x.id = exception_id and private.is_party(x.employment_id)));

-- ---------------------------------------------------------------------------
-- Schedule helpers
-- ---------------------------------------------------------------------------

-- Is this date a scheduled workday: inside the employment, under an accepted agreement, and not a weekly off?
create function private.is_workday(emp uuid, d date) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.employments e
    join lateral (
      select a.weekly_off_days from public.agreements a
      where a.employment_id = e.id and a.status = 'active' and a.effective_from <= d
      order by a.effective_from desc limit 1
    ) ag on true
    where e.id = emp
      and d >= e.start_date and (e.end_date is null or d <= e.end_date)
      and not (extract(dow from d)::smallint = any (ag.weekly_off_days))
  )
$$;

-- Rule D5: past attendance can be changed in the current month and in the previous month.
-- (P4 adds: the previous month only while it is not settled.)
create function private.earliest_editable_date() returns date
language sql stable
set search_path = ''
as $$ select (date_trunc('month', private.today()) - interval '1 month')::date $$;

create function private.require_editable(d date) returns void
language plpgsql stable
set search_path = ''
as $$
begin
  if d < private.earliest_editable_date() then perform private.raise_error('month_closed'); end if;
end $$;

-- Load an employment for an action by its owner (or helper), checking it is active.
create function private.employment_for(emp uuid, as_owner boolean) returns public.employments
language plpgsql security definer
set search_path = ''
as $$
declare v public.employments;
begin
  if auth.uid() is null then perform private.raise_error('not_authenticated'); end if;
  select * into v from public.employments where id = emp;
  if v.id is null or (as_owner and v.owner_id <> auth.uid()) or (not as_owner and v.helper_id is distinct from auth.uid()) then
    perform private.raise_error('not_found');
  end if;
  if v.status <> 'active' then perform private.raise_error('employment_not_active'); end if;
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- Owner: mark absent / day off, or remove it
-- ---------------------------------------------------------------------------
create function public.mark_absent(p_employment_id uuid, p_date date, p_note text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_emp public.employments := private.employment_for(p_employment_id, true);
  v_existing public.attendance_exceptions;
  v_id uuid;
begin
  if p_date is null or p_date > private.today() then perform private.raise_error('date_in_future'); end if;
  perform private.require_editable(p_date);
  if not private.is_workday(v_emp.id, p_date) then perform private.raise_error('not_a_workday'); end if;

  select * into v_existing from public.attendance_exceptions
   where employment_id = v_emp.id and work_date = p_date and state <> 'voided' for update;
  if v_existing.kind = 'leave' then perform private.raise_error('on_leave'); end if;
  if v_existing.kind = 'absent' then perform private.raise_error('already_marked'); end if;
  if v_existing.kind = 'owner_day_off' then
    -- Replacing "not needed" with "absent": keep the old record, voided.
    update public.attendance_exceptions set state = 'voided', voided_by = auth.uid(), voided_at = now()
     where id = v_existing.id;
  end if;

  insert into public.attendance_exceptions (employment_id, work_date, kind, marked_by, note)
  values (v_emp.id, p_date, 'absent', auth.uid(), nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;

  perform private.notify(v_emp.helper_id, 'absence_recorded', jsonb_build_object('date', p_date),
    v_emp.id, 'attendance', v_id);
  perform private.audit(v_emp.id, 'attendance', v_id, 'absence_recorded', null, jsonb_build_object('date', p_date));
  return v_id;
end $$;

-- A day the owner did not need work (travel etc.). Paid. Can be planned up to 60 days ahead.
create function public.mark_owner_day_off(p_employment_id uuid, p_date date, p_note text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_emp public.employments := private.employment_for(p_employment_id, true);
  v_id uuid;
begin
  if p_date is null or p_date > private.today() + 60 then perform private.raise_error('invalid_date'); end if;
  perform private.require_editable(p_date);
  if not private.is_workday(v_emp.id, p_date) then perform private.raise_error('not_a_workday'); end if;
  if exists (select 1 from public.attendance_exceptions
             where employment_id = v_emp.id and work_date = p_date and state <> 'voided') then
    perform private.raise_error('already_marked');
  end if;

  insert into public.attendance_exceptions (employment_id, work_date, kind, marked_by, note)
  values (v_emp.id, p_date, 'owner_day_off', auth.uid(), nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;

  perform private.notify(v_emp.helper_id, 'owner_day_off', jsonb_build_object('date', p_date),
    v_emp.id, 'attendance', v_id);
  perform private.audit(v_emp.id, 'attendance', v_id, 'owner_day_off', null, jsonb_build_object('date', p_date));
  return v_id;
end $$;

-- Owner removes an absence or day off they recorded (a mistake, or settled in the helper's favour).
create function public.remove_attendance_mark(p_exception_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_x public.attendance_exceptions;
  v_emp public.employments;
begin
  select * into v_x from public.attendance_exceptions where id = p_exception_id for update;
  if v_x.id is null then perform private.raise_error('not_found'); end if;
  v_emp := private.employment_for(v_x.employment_id, true);
  if v_x.state = 'voided' then perform private.raise_error('not_found'); end if;
  if v_x.kind = 'leave' then perform private.raise_error('on_leave'); end if;
  perform private.require_editable(v_x.work_date);

  update public.attendance_exceptions set state = 'voided', voided_by = auth.uid(), voided_at = now()
   where id = v_x.id;
  -- An open concern about it is settled in the helper's favour.
  update public.attendance_concerns
     set status = 'resolved', resolution = 'changed_to_present', resolved_by = auth.uid(), resolved_at = now(),
         resolution_note = coalesce(resolution_note, 'Absence removed')
   where exception_id = v_x.id and status = 'open';

  if v_x.kind = 'absent' then
    perform private.notify(v_emp.helper_id, 'absence_removed', jsonb_build_object('date', v_x.work_date),
      v_emp.id, 'attendance', v_x.id);
  end if;
  perform private.audit(v_emp.id, 'attendance', v_x.id, 'removed', jsonb_build_object('kind', v_x.kind, 'state', v_x.state), null);
end $$;

-- ---------------------------------------------------------------------------
-- Concerns
-- ---------------------------------------------------------------------------
create function public.raise_concern(p_exception_id uuid, p_message text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_x public.attendance_exceptions;
  v_emp public.employments;
  v_id uuid;
begin
  select * into v_x from public.attendance_exceptions where id = p_exception_id for update;
  if v_x.id is null then perform private.raise_error('not_found'); end if;
  v_emp := private.employment_for(v_x.employment_id, false);
  if v_x.kind <> 'absent' or v_x.state <> 'recorded' then perform private.raise_error('cannot_raise_concern'); end if;
  perform private.require_editable(v_x.work_date);

  update public.attendance_exceptions set state = 'disputed' where id = v_x.id;
  insert into public.attendance_concerns (exception_id, raised_by, message)
  values (v_x.id, auth.uid(), nullif(btrim(coalesce(p_message, '')), ''))
  returning id into v_id;

  perform private.notify(v_emp.owner_id, 'concern_raised',
    jsonb_build_object('helper_name', v_emp.helper_display_name, 'date', v_x.work_date), v_emp.id, 'attendance', v_x.id);
  perform private.audit(v_emp.id, 'concern', v_id, 'raised', null, jsonb_build_object('date', v_x.work_date));
  return v_id;
end $$;

create function public.resolve_concern(p_concern_id uuid, p_keep_absent boolean, p_note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_c public.attendance_concerns;
  v_x public.attendance_exceptions;
  v_emp public.employments;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select * into v_c from public.attendance_concerns where id = p_concern_id for update;
  if v_c.id is null then perform private.raise_error('not_found'); end if;
  select * into v_x from public.attendance_exceptions where id = v_c.exception_id for update;
  v_emp := private.employment_for(v_x.employment_id, true);
  if v_c.status <> 'open' then perform private.raise_error('concern_not_open'); end if;
  if p_keep_absent is null then perform private.raise_error('invalid_request'); end if;
  if v_note is null then perform private.raise_error('note_required'); end if;

  update public.attendance_concerns
     set status = 'resolved',
         resolution = case when p_keep_absent then 'kept_absent' else 'changed_to_present' end::public.concern_resolution,
         resolution_note = v_note, resolved_by = auth.uid(), resolved_at = now()
   where id = v_c.id;
  update public.attendance_exceptions
     set state = case when p_keep_absent then 'resolved_absent' else 'resolved_present' end::public.exception_state
   where id = v_x.id;

  perform private.notify(v_emp.helper_id, 'concern_resolved',
    jsonb_build_object('date', v_x.work_date, 'kept_absent', p_keep_absent), v_emp.id, 'attendance', v_x.id);
  perform private.audit(v_emp.id, 'concern', v_c.id, case when p_keep_absent then 'kept_absent' else 'changed_to_present' end,
    null, null);
end $$;

-- ---------------------------------------------------------------------------
-- Leave
-- ---------------------------------------------------------------------------
create function public.request_leave(
  p_employment_id uuid, p_start date, p_end date, p_reason public.leave_reason, p_note text
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_emp public.employments := private.employment_for(p_employment_id, false);
  v_id uuid;
begin
  if p_start is null or p_end is null or p_end < p_start or p_end - p_start > 60 or p_reason is null then
    perform private.raise_error('invalid_dates');
  end if;
  perform private.require_editable(p_start);
  if p_end > private.today() + 365 then perform private.raise_error('invalid_dates'); end if;
  if p_start < v_emp.start_date or (v_emp.end_date is not null and p_end > v_emp.end_date) then
    perform private.raise_error('invalid_dates');
  end if;
  if not exists (select 1 from generate_series(p_start, p_end, interval '1 day') g(d)
                 where private.is_workday(v_emp.id, g.d::date)) then
    perform private.raise_error('no_workdays');
  end if;
  if exists (select 1 from public.leave_requests
             where employment_id = v_emp.id and status in ('pending', 'approved')
               and daterange(start_date, end_date, '[]') && daterange(p_start, p_end, '[]')) then
    perform private.raise_error('leave_overlaps');
  end if;

  insert into public.leave_requests (employment_id, requested_by, start_date, end_date, reason, note)
  values (v_emp.id, auth.uid(), p_start, p_end, p_reason, nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;

  perform private.notify(v_emp.owner_id, 'leave_requested',
    jsonb_build_object('helper_name', v_emp.helper_display_name, 'start', p_start, 'end', p_end),
    v_emp.id, 'leave', v_id);
  perform private.audit(v_emp.id, 'leave', v_id, 'requested', null,
    jsonb_build_object('start', p_start, 'end', p_end, 'reason', p_reason));
  return v_id;
end $$;

create function public.decide_leave(p_leave_id uuid, p_approve boolean, p_note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_l public.leave_requests;
  v_emp public.employments;
  v_day date;
begin
  select * into v_l from public.leave_requests where id = p_leave_id for update;
  if v_l.id is null then perform private.raise_error('not_found'); end if;
  v_emp := private.employment_for(v_l.employment_id, true);
  if v_l.status <> 'pending' then perform private.raise_error('leave_not_pending'); end if;
  if p_approve is null then perform private.raise_error('invalid_request'); end if;

  if p_approve then
    perform private.require_editable(v_l.start_date);
    for v_day in select g::date from generate_series(v_l.start_date, v_l.end_date, interval '1 day') g loop
      -- Rule D4: only scheduled workdays become leave days; weekly offs stay weekly offs.
      continue when not private.is_workday(v_emp.id, v_day);
      -- Paid leave replaces an absence or day off already recorded on that day (in the helper's favour).
      update public.attendance_exceptions set state = 'voided', voided_by = auth.uid(), voided_at = now()
       where employment_id = v_emp.id and work_date = v_day and state <> 'voided' and kind <> 'leave';
      update public.attendance_concerns
         set status = 'resolved', resolution = 'changed_to_present', resolved_by = auth.uid(), resolved_at = now(),
             resolution_note = 'Covered by approved leave'
       where status = 'open' and exception_id in (
         select id from public.attendance_exceptions where employment_id = v_emp.id and work_date = v_day);
      insert into public.attendance_exceptions (employment_id, work_date, kind, leave_request_id, marked_by)
      values (v_emp.id, v_day, 'leave', v_l.id, auth.uid());
    end loop;
  end if;

  update public.leave_requests
     set status = case when p_approve then 'approved' else 'rejected' end::public.leave_status,
         decided_by = auth.uid(), decided_at = now(), decision_note = nullif(btrim(coalesce(p_note, '')), '')
   where id = v_l.id;

  perform private.notify(v_emp.helper_id, case when p_approve then 'leave_approved' else 'leave_rejected' end,
    jsonb_build_object('start', v_l.start_date, 'end', v_l.end_date), v_emp.id, 'leave', v_l.id);
  perform private.audit(v_emp.id, 'leave', v_l.id, case when p_approve then 'approved' else 'rejected' end, null, null);
end $$;

-- Helper withdraws a leave request: any pending one, or an approved one that has not started.
create function public.cancel_leave(p_leave_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_l public.leave_requests;
  v_emp public.employments;
begin
  select * into v_l from public.leave_requests where id = p_leave_id for update;
  if v_l.id is null then perform private.raise_error('not_found'); end if;
  v_emp := private.employment_for(v_l.employment_id, false);
  if not (v_l.status = 'pending' or (v_l.status = 'approved' and v_l.start_date > private.today())) then
    perform private.raise_error('cannot_cancel_leave');
  end if;

  update public.attendance_exceptions set state = 'voided', voided_by = auth.uid(), voided_at = now()
   where leave_request_id = v_l.id and state <> 'voided';
  update public.leave_requests set status = 'cancelled' where id = v_l.id;

  perform private.notify(v_emp.owner_id, 'leave_cancelled',
    jsonb_build_object('helper_name', v_emp.helper_display_name, 'start', v_l.start_date, 'end', v_l.end_date),
    v_emp.id, 'leave', v_l.id);
  perform private.audit(v_emp.id, 'leave', v_l.id, 'cancelled', null, null);
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke execute on function
  public.mark_absent(uuid, date, text),
  public.mark_owner_day_off(uuid, date, text),
  public.remove_attendance_mark(uuid),
  public.raise_concern(uuid, text),
  public.resolve_concern(uuid, boolean, text),
  public.request_leave(uuid, date, date, public.leave_reason, text),
  public.decide_leave(uuid, boolean, text),
  public.cancel_leave(uuid)
from public, anon;
grant execute on function
  public.mark_absent(uuid, date, text),
  public.mark_owner_day_off(uuid, date, text),
  public.remove_attendance_mark(uuid),
  public.raise_concern(uuid, text),
  public.resolve_concern(uuid, boolean, text),
  public.request_leave(uuid, date, date, public.leave_reason, text),
  public.decide_leave(uuid, boolean, text),
  public.cancel_leave(uuid)
to authenticated;
revoke execute on function
  private.is_workday(uuid, date), private.earliest_editable_date(), private.require_editable(date),
  private.employment_for(uuid, boolean)
from public, anon, authenticated;
