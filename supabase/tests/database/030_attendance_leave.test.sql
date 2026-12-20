-- P3: attendance exceptions, concerns, leave. Dates are relative to today (India time).
-- Lakshmi (H) works for Asha (A) from the 1st of last month, Sunday off. B is another owner.
begin;
select plan(33);

insert into auth.users (id, phone, phone_confirmed_at, aud, role) values
  ('a0000000-0000-0000-0000-00000000000a', '918000000001', now(), 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-00000000000b', '918000000002', now(), 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-00000000000c', '918000000003', now(), 'authenticated', 'authenticated');

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Asia/Kolkata')::date $$;
-- The most recent Sunday on or before today.
create function pg_temp.sunday() returns date language sql as $$
  select pg_temp.today() - extract(dow from pg_temp.today())::int $$;
-- The n-th most recent workday (not Sunday) strictly before today.
create function pg_temp.workday(n int) returns date language sql as $$
  select d::date from generate_series(pg_temp.today() - 1, pg_temp.today() - 30, interval '-1 day') d
  where extract(dow from d) <> 0 order by d desc offset n - 1 limit 1 $$;
grant execute on function pg_temp.login(uuid), pg_temp.today(), pg_temp.sunday(), pg_temp.workday(int) to authenticated;
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('emp', (public.create_employment_with_invite('Lakshmi', '+918000000003', 'cooking', null,
  (date_trunc('month', pg_temp.today()) - interval '1 month')::date, 500000, array[0]::smallint[], 5::smallint)
  ->> 'employment_id')::uuid);
select set_config('test.code', (select code from public.invitations order by created_at desc limit 1), true);
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select public.respond_invitation(current_setting('test.code'), true);
create function pg_temp.emp() returns uuid language sql as $$ select id from ids where name = 'emp' $$;
grant execute on function pg_temp.emp() to authenticated;

-- ---------------------------------------------------------------------------
-- Owner marks absences
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('abs1', public.mark_absent(pg_temp.emp(), pg_temp.workday(1), 'Did not come'));
select is((select state::text from public.attendance_exceptions where id = (select id from ids where name = 'abs1')),
  'recorded', 'owner records an absence');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), pg_temp.workday(1), null) $$, 'P0001', 'already_marked',
  'the same day cannot be marked twice');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), pg_temp.sunday(), null) $$, 'P0001', 'not_a_workday',
  'a weekly off cannot be an absence');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), pg_temp.today() + 1, null) $$, 'P0001', 'date_in_future',
  'future days cannot be marked absent');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), (date_trunc('month', pg_temp.today()) - interval '1 month')::date - 1, null) $$,
  'P0001', 'month_closed', 'months before last month are closed');

-- Helper and other owner
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notifications where type = 'absence_recorded'), 1, 'the helper is told');
select is((select count(*)::int from public.attendance_exceptions), 1, 'the helper can see the absence');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), pg_temp.workday(2), null) $$, 'P0001', 'not_found',
  'the helper cannot mark absences');
select throws_ok($$ insert into public.attendance_exceptions (employment_id, work_date, kind, marked_by)
  values (pg_temp.emp(), pg_temp.workday(3), 'leave', auth.uid()) $$, '42501', null, 'no direct writes');
select pg_temp.login('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.attendance_exceptions), 0, 'another owner sees nothing');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), pg_temp.workday(2), null) $$, 'P0001', 'not_found',
  'another owner cannot mark absences');

-- ---------------------------------------------------------------------------
-- Concern: raised by the helper, resolved by the owner
-- ---------------------------------------------------------------------------
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
insert into ids values ('c1', public.raise_concern((select id from ids where name = 'abs1'), 'I was there in the morning'));
select is((select state::text from public.attendance_exceptions where id = (select id from ids where name = 'abs1')),
  'disputed', 'raising a concern puts the absence under review');
select throws_ok(format($$ select public.raise_concern('%s', null) $$, (select id from ids where name = 'abs1')),
  'P0001', 'cannot_raise_concern', 'only one concern at a time');

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'concern_raised'), 1, 'the owner is told');
select throws_ok(format($$ select public.raise_concern('%s', null) $$, (select id from ids where name = 'abs1')),
  'P0001', 'not_found', 'the owner cannot raise a concern');
select throws_ok(format($$ select public.resolve_concern('%s', false, '  ') $$, (select id from ids where name = 'c1')),
  'P0001', 'note_required', 'resolving needs a reason');
select lives_ok(format($$ select public.resolve_concern('%s', false, 'Checked: she came at 7') $$, (select id from ids where name = 'c1')),
  'the owner resolves it as present');
select is((select state::text from public.attendance_exceptions where id = (select id from ids where name = 'abs1')),
  'resolved_present', 'the absence is now resolved as present');
select is((select resolution::text from public.attendance_concerns where id = (select id from ids where name = 'c1')),
  'changed_to_present', 'the concern keeps the outcome');
select throws_ok(format($$ select public.resolve_concern('%s', true, 'again') $$, (select id from ids where name = 'c1')),
  'P0001', 'concern_not_open', 'a resolved concern cannot be resolved again');

-- ---------------------------------------------------------------------------
-- Day off (paid), replaced by absence, then removed
-- ---------------------------------------------------------------------------
insert into ids values ('off2', public.mark_owner_day_off(pg_temp.emp(), pg_temp.workday(2), 'We were travelling'));
insert into ids values ('abs2', public.mark_absent(pg_temp.emp(), pg_temp.workday(2), null));
select is((select state::text from public.attendance_exceptions where id = (select id from ids where name = 'off2')),
  'voided', 'marking absent replaces the day off, which stays in the history');
select lives_ok(format($$ select public.remove_attendance_mark('%s') $$, (select id from ids where name = 'abs2')),
  'the owner removes the absence');
select is((select count(*)::int from public.attendance_exceptions where work_date = pg_temp.workday(2) and state <> 'voided'), 0,
  'that day is back to normal');

-- ---------------------------------------------------------------------------
-- Leave
-- ---------------------------------------------------------------------------
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
insert into ids values ('l1', public.request_leave(pg_temp.emp(), pg_temp.today() + 1, pg_temp.today() + 7, 'family', 'Wedding'));
select throws_ok($$ select public.request_leave(pg_temp.emp(), pg_temp.today() + 3, pg_temp.today() + 4, 'personal', null) $$,
  'P0001', 'leave_overlaps', 'overlapping leave is refused');
select throws_ok($$ select public.request_leave(pg_temp.emp(), pg_temp.sunday() + 14, pg_temp.sunday() + 14, 'personal', null) $$,
  'P0001', 'no_workdays', 'leave on only a weekly off is refused');

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'leave_requested'), 1, 'the owner is told');
select lives_ok(format($$ select public.decide_leave('%s', true, null) $$, (select id from ids where name = 'l1')),
  'the owner approves');
select is((select count(*)::int from public.attendance_exceptions where leave_request_id = (select id from ids where name = 'l1')), 6,
  'seven days of leave with one Sunday = six leave days (rule D4)');
select throws_ok(format($$ select public.decide_leave('%s', false, null) $$, (select id from ids where name = 'l1')),
  'P0001', 'leave_not_pending', 'a decided request cannot be decided again');

select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select lives_ok(format($$ select public.cancel_leave('%s') $$, (select id from ids where name = 'l1')),
  'the helper cancels approved leave that has not started');
select is((select count(*)::int from public.attendance_exceptions where leave_request_id = (select id from ids where name = 'l1') and state <> 'voided'), 0,
  'its leave days are removed');

-- Approved leave covers an absence already recorded on that day.
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('abs3', public.mark_absent(pg_temp.emp(), pg_temp.workday(3), null));
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
insert into ids values ('l2', public.request_leave(pg_temp.emp(), pg_temp.workday(3), pg_temp.workday(3), 'illness', null));
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select public.decide_leave((select id from ids where name = 'l2'), true, null);
select is((select state::text from public.attendance_exceptions where id = (select id from ids where name = 'abs3')),
  'voided', 'approved leave replaces the absence (in the helper''s favour)');
select is((select kind::text from public.attendance_exceptions where work_date = pg_temp.workday(3) and state <> 'voided'),
  'leave', 'that day is now paid leave');

select * from finish();
rollback;
