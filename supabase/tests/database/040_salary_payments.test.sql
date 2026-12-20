-- P4: salary engine parity (plan-v1 §8 T-cases, same numbers as src/domain/__tests__/salary.test.ts),
-- then payments, bonuses, settling, locking and ending, as real users.
begin;
select plan(63);

insert into auth.users (id, phone, phone_confirmed_at, aud, role) values
  ('a0000000-0000-0000-0000-00000000000a', '918000000001', now(), 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-00000000000b', '918000000002', now(), 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-00000000000c', '918000000003', now(), 'authenticated', 'authenticated');
insert into public.households (id, owner_id) values
  ('d0000000-0000-0000-0000-00000000000d', 'a0000000-0000-0000-0000-00000000000a');

-- ---------------------------------------------------------------------------
-- Part 1: the engine on fixed months (₹5,000, Sunday off). Rows are inserted directly.
-- 1 Jul 2027 is a Thursday; its Sundays are 4, 11, 18, 25 (27 workdays).
-- ---------------------------------------------------------------------------
create function pg_temp.mk(p_start date, p_end date, p_salary bigint default 500000) returns uuid
language plpgsql as $$
declare v uuid;
begin
  insert into public.employments (household_id, owner_id, helper_id, helper_phone, helper_display_name,
                                  work_type, start_date, end_date, status)
  values ('d0000000-0000-0000-0000-00000000000d', 'a0000000-0000-0000-0000-00000000000a',
          'c0000000-0000-0000-0000-00000000000c', '+918000000003', 'H', 'cleaning', p_start, p_end, 'ended')
  returning id into v;
  insert into public.agreements (employment_id, version, monthly_salary_paise, weekly_off_days, payment_due_day,
                                 effective_from, status, proposed_by)
  values (v, 1, p_salary, array[0]::smallint[], 5, p_start, 'active', 'a0000000-0000-0000-0000-00000000000a');
  return v;
end $$;
create function pg_temp.absent(emp uuid, d date, st public.exception_state default 'recorded') returns void
language sql as $$
  insert into public.attendance_exceptions (employment_id, work_date, kind, state, marked_by)
  values (emp, d, 'absent', st, 'a0000000-0000-0000-0000-00000000000a') $$;
create function pg_temp.calc(emp uuid, m date, as_of date default '2030-01-01', credit bigint default 0) returns jsonb
language sql as $$ select private.salary_core(emp, m, credit, null, as_of) $$;
create function pg_temp.payable(emp uuid, m date) returns bigint
language sql as $$ select (pg_temp.calc(emp, m) ->> 'payable_paise')::bigint $$;

create temp table e (name text primary key, id uuid);
insert into e values
  ('jul', pg_temp.mk('2027-07-01', null)), ('jun', pg_temp.mk('2027-06-01', null)),
  ('feb27', pg_temp.mk('2027-02-01', null)), ('feb28', pg_temp.mk('2028-02-01', null)),
  ('jul1', pg_temp.mk('2027-07-01', null)), ('jun1', pg_temp.mk('2027-06-01', null)),
  ('feb1', pg_temp.mk('2027-02-01', null)), ('jul3', pg_temp.mk('2027-07-01', null)),
  ('all', pg_temp.mk('2027-07-01', null)), ('review', pg_temp.mk('2027-07-01', null)),
  ('kept', pg_temp.mk('2027-07-01', null)), ('leave', pg_temp.mk('2027-07-01', null)),
  ('start16', pg_temp.mk('2027-07-16', null)), ('end10', pg_temp.mk('2027-06-01', '2027-06-10')),
  ('raise', pg_temp.mk('2027-07-01', null)), ('odd', pg_temp.mk('2027-07-01', null, 499900)),
  ('paid', pg_temp.mk('2027-07-01', null)), ('over', pg_temp.mk('2027-07-01', null));
create function pg_temp.e(n text) returns uuid language sql as $$ select id from e where name = n $$;

select pg_temp.absent(pg_temp.e('jul1'), '2027-07-05');
select pg_temp.absent(pg_temp.e('jun1'), '2027-06-01');
select pg_temp.absent(pg_temp.e('feb1'), '2027-02-01');
select pg_temp.absent(pg_temp.e('jul3'), d::date) from generate_series('2027-07-05'::date, '2027-07-07', '1 day') d;
select pg_temp.absent(pg_temp.e('all'), d::date) from generate_series('2027-07-01'::date, '2027-07-31', '1 day') d
 where extract(dow from d) <> 0;
select pg_temp.absent(pg_temp.e('review'), '2027-07-05', 'disputed');
select pg_temp.absent(pg_temp.e('kept'), '2027-07-05', 'resolved_absent');
insert into public.attendance_exceptions (employment_id, work_date, kind, state, marked_by, leave_request_id)
select pg_temp.e('leave'), d::date, 'owner_day_off', 'recorded', 'a0000000-0000-0000-0000-00000000000a', null
  from generate_series('2027-07-05'::date, '2027-07-14', '1 day') d where extract(dow from d) <> 0;
insert into public.agreements (employment_id, version, monthly_salary_paise, weekly_off_days, payment_due_day,
                               effective_from, status, proposed_by)
values (pg_temp.e('raise'), 2, 600000, array[0]::smallint[], 5, '2027-07-16', 'active', 'a0000000-0000-0000-0000-00000000000a');
insert into public.payments (employment_id, month, amount_paise, paid_on, method, kind, recorded_by) values
  (pg_temp.e('paid'), '2027-07-01', 200000, '2027-07-10', 'cash', 'advance', 'a0000000-0000-0000-0000-00000000000a'),
  (pg_temp.e('paid'), '2027-07-01', 100000, '2027-07-31', 'upi', 'salary', 'a0000000-0000-0000-0000-00000000000a'),
  (pg_temp.e('over'), '2027-07-01', 520000, '2027-07-31', 'cash', 'salary', 'a0000000-0000-0000-0000-00000000000a');
insert into public.salary_adjustments (employment_id, month, amount_paise, note, created_by)
values (pg_temp.e('jul'), '2027-08-01', 50000, 'Diwali', 'a0000000-0000-0000-0000-00000000000a');

select is(pg_temp.payable(pg_temp.e('jul'), '2027-07-01'), 500000::bigint, 'T1 Jul, no absence: exactly ₹5,000');
select is(pg_temp.payable(pg_temp.e('jun'), '2027-06-01'), 500000::bigint, 'T2 Jun: ₹5,000');
select is(pg_temp.payable(pg_temp.e('feb27'), '2027-02-01'), 500000::bigint, 'T3 Feb 2027: ₹5,000');
select is(pg_temp.payable(pg_temp.e('feb28'), '2028-02-01'), 500000::bigint, 'T4 Feb 2028: ₹5,000');
select is(pg_temp.payable(pg_temp.e('jul1'), '2027-07-01'), 483871::bigint, 'T5 Jul, 1 absence: ₹4,838.71');
select is(pg_temp.payable(pg_temp.e('jun1'), '2027-06-01'), 483333::bigint, 'T6 Jun, 1 absence: ₹4,833.33');
select is(pg_temp.payable(pg_temp.e('feb1'), '2027-02-01'), 482143::bigint, 'T7 Feb, 1 absence: ₹4,821.43');
select is(pg_temp.payable(pg_temp.e('jul3'), '2027-07-01'), 451613::bigint, 'T8 Jul, 3 absences: ₹4,516.13');
select is(pg_temp.payable(pg_temp.e('all'), '2027-07-01'), 64516::bigint, 'T9 absent every workday: Sundays stay paid');
select is(pg_temp.payable(pg_temp.e('leave'), '2027-07-01'), 500000::bigint, 'T11 owner away: still ₹5,000');
select is(pg_temp.payable(pg_temp.e('review'), '2027-07-01'), 500000::bigint, 'T14 under review: not deducted');
select is((pg_temp.calc(pg_temp.e('review'), '2027-07-01') ->> 'provisional_paise')::bigint, 16129::bigint,
  'T14 provisional ₹161.29 shown');
select is(pg_temp.payable(pg_temp.e('kept'), '2027-07-01'), 483871::bigint, 'T16 kept absent: deducted');
select is(pg_temp.payable(pg_temp.e('start16'), '2027-07-01'), 258065::bigint, 'T17 start 16 Jul: ₹2,580.65');
select is(pg_temp.payable(pg_temp.e('end10'), '2027-06-01'), 166667::bigint, 'T18 end 10 Jun: ₹1,666.67');
select is(pg_temp.payable(pg_temp.e('raise'), '2027-07-01'), 551613::bigint, 'T19 raise from 16 Jul: ₹5,516.13');
select pg_temp.absent(pg_temp.e('raise'), '2027-07-20');
select is((pg_temp.calc(pg_temp.e('raise'), '2027-07-01') ->> 'deductions_paise')::bigint, 19355::bigint,
  'T20 absence after the raise: ₹193.55');
select is((pg_temp.calc(pg_temp.e('paid'), '2027-07-01') ->> 'pending_paise')::bigint, 200000::bigint,
  'T21 paid ₹3,000 (₹2,000 advance + ₹1,000): ₹2,000 to pay');
select is((pg_temp.calc(pg_temp.e('paid'), '2027-07-01') ->> 'advance_paise')::bigint, 200000::bigint,
  'the advance is shown separately');
select is((pg_temp.calc(pg_temp.e('over'), '2027-07-01') ->> 'overpaid_paise')::bigint, 20000::bigint,
  'T22 paid ₹5,200: overpaid ₹200');
select is((private.salary_summary(pg_temp.e('over'), '2027-08-01') ->> 'pending_paise')::bigint, 480000::bigint,
  'T22 the ₹200 carries into August: ₹4,800 to pay');
select is((pg_temp.calc(pg_temp.e('jul'), '2027-07-01', '2027-07-10') ->> 'earned_to_date_paise')::bigint, 161290::bigint,
  'T23 earned by 10 Jul: ₹1,612.90');
select is((pg_temp.calc(pg_temp.e('jul'), '2027-07-01', '2027-07-31') ->> 'earned_to_date_paise')::bigint, 500000::bigint,
  'T24 earned by 31 Jul equals the month');
select is(pg_temp.payable(pg_temp.e('odd'), '2027-07-01'), 499900::bigint, 'T25 ₹4,999: no paise lost');
select is(pg_temp.payable(pg_temp.e('jul'), '2027-08-01'), 550000::bigint, 'a ₹500 bonus raises the month to ₹5,500');

-- ---------------------------------------------------------------------------
-- Part 2: real flow, dates relative to today. Started on the 1st of last month.
-- ---------------------------------------------------------------------------
delete from public.employments;
create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.this_month() returns date language sql as $$
  select date_trunc('month', (now() at time zone 'Asia/Kolkata'))::date $$;
create function pg_temp.last_month() returns date language sql as $$
  select (pg_temp.this_month() - interval '1 month')::date $$;
-- A workday (not Sunday) in last month.
create function pg_temp.last_month_workday() returns date language sql as $$
  select d::date from generate_series(pg_temp.last_month(), pg_temp.last_month() + 6, '1 day') d
  where extract(dow from d) <> 0 limit 1 $$;
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
grant execute on all functions in schema pg_temp to authenticated;

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('emp', (public.create_employment_with_invite('Lakshmi', '+918000000003', 'cooking', null,
  pg_temp.last_month(), 500000, array[0]::smallint[], 5::smallint) ->> 'employment_id')::uuid);
select set_config('test.code', (select code from public.invitations order by created_at desc limit 1), true);
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select public.respond_invitation(current_setting('test.code'), true);
create function pg_temp.emp() returns uuid language sql as $$ select id from ids where name = 'emp' $$;
grant execute on function pg_temp.emp() to authenticated;

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is(public.get_salary(pg_temp.emp(), pg_temp.last_month()) ->> 'payable_paise', '500000',
  'last month (a full month) is ₹5,000');
select is(public.get_salary(pg_temp.emp(), pg_temp.last_month()) ->> 'settle_blocker', 'still_to_pay',
  'it cannot be settled while money is owed');
select throws_ok($$ select public.settle_month(pg_temp.emp(), pg_temp.last_month()) $$, 'P0001', 'still_to_pay',
  'settling is refused with the reason');
select throws_ok($$ select public.record_payment(pg_temp.emp(), pg_temp.last_month(), 10000, (now() at time zone 'Asia/Kolkata')::date, 'cash', 'advance', null) $$,
  'P0001', 'advance_current_month_only', 'an advance is only for the running month');
select throws_ok($$ select public.record_payment(pg_temp.emp(), pg_temp.last_month(), 0, (now() at time zone 'Asia/Kolkata')::date, 'cash', 'salary', null) $$,
  'P0001', 'invalid_amount', 'amount must be positive');
select throws_ok($$ select public.record_payment(pg_temp.emp(), (pg_temp.this_month() + interval '1 month')::date, 100, (now() at time zone 'Asia/Kolkata')::date, 'cash', 'salary', null) $$,
  'P0001', 'invalid_month', 'no payments for future months');
insert into ids values ('p1', public.record_payment(pg_temp.emp(), pg_temp.last_month(), 500000,
  (now() at time zone 'Asia/Kolkata')::date, 'upi', 'salary', 'December'));
select is(public.get_salary(pg_temp.emp(), pg_temp.last_month()) ->> 'pending_paise', '0', 'paid in full');
select is(public.get_salary(pg_temp.emp(), pg_temp.last_month()) ->> 'settle_blocker', null, 'now it can be settled');

-- Helper and another owner
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notifications where type = 'payment_recorded'), 1, 'the helper is told');
select is(public.get_salary(pg_temp.emp(), pg_temp.last_month()) ->> 'paid_paise', '500000', 'the helper sees the same numbers');
select throws_ok($$ select public.settle_month(pg_temp.emp(), pg_temp.last_month()) $$, 'P0001', 'not_found',
  'the helper cannot settle');
select throws_ok($$ select public.record_payment(pg_temp.emp(), pg_temp.this_month(), 100, (now() at time zone 'Asia/Kolkata')::date, 'cash', 'salary', null) $$,
  'P0001', 'not_found', 'the helper cannot record payments');
select pg_temp.login('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.payments), 0, 'another owner sees no payments');
select throws_ok($$ select public.get_salary(pg_temp.emp(), pg_temp.last_month()) $$, 'P0001', 'not_found',
  'another owner cannot read the salary');
select throws_ok($$ insert into public.payments (employment_id, month, amount_paise, paid_on, method, recorded_by)
  values (pg_temp.emp(), pg_temp.this_month(), 1, now()::date, 'cash', auth.uid()) $$, '42501', null, 'no direct writes');

-- Settle, twice
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is(public.settle_month(pg_temp.emp(), pg_temp.last_month()) ->> 'status', 'settled', 'the owner settles last month');
select is(public.settle_month(pg_temp.emp(), pg_temp.last_month()) ->> 'paid_paise', '500000', 'T26 settling again changes nothing');
select is((select count(*)::int from public.salary_periods), 1, 'T26 one settled record');
select throws_ok($$ select public.mark_absent(pg_temp.emp(), pg_temp.last_month_workday(), null) $$, 'P0001', 'month_settled',
  'a settled month takes no absences');
select throws_ok($$ select public.record_payment(pg_temp.emp(), pg_temp.last_month(), 100, (now() at time zone 'Asia/Kolkata')::date, 'cash', 'salary', null) $$,
  'P0001', 'month_settled', 'or payments');
select throws_ok($$ select public.add_bonus(pg_temp.emp(), pg_temp.last_month(), 100, 'x') $$, 'P0001', 'month_settled',
  'or bonuses');
select throws_ok(format($$ select public.reverse_payment('%s', 'mistake') $$, (select id from ids where name = 'p1')),
  'P0001', 'month_settled', 'or reversals');
select throws_ok($$ select public.settle_month(pg_temp.emp(), pg_temp.this_month()) $$, 'P0001', 'month_not_over',
  'the running month cannot be settled');

-- This month: bonus, advance, reversal
select throws_ok($$ select public.add_bonus(pg_temp.emp(), pg_temp.this_month(), 50000, '  ') $$, 'P0001', 'note_required',
  'a bonus needs a note');
select lives_ok($$ select public.add_bonus(pg_temp.emp(), pg_temp.this_month(), 50000, 'Festival') $$, 'the owner adds a bonus');
insert into ids values ('adv', public.record_payment(pg_temp.emp(), pg_temp.this_month(), 200000,
  (now() at time zone 'Asia/Kolkata')::date, 'cash', 'advance', null));
select is(public.get_salary(pg_temp.emp(), pg_temp.this_month()) ->> 'pending_paise', '350000',
  '₹5,000 + ₹500 bonus − ₹2,000 advance = ₹3,500 to pay');
select throws_ok(format($$ select public.reverse_payment('%s', '') $$, (select id from ids where name = 'adv')),
  'P0001', 'note_required', 'a reversal needs a reason');
select lives_ok(format($$ select public.reverse_payment('%s', 'Entered twice') $$, (select id from ids where name = 'adv')),
  'the owner reverses it');
select throws_ok(format($$ select public.reverse_payment('%s', 'again') $$, (select id from ids where name = 'adv')),
  'P0001', 'payment_already_reversed', 'only once');
select is(public.get_salary(pg_temp.emp(), pg_temp.this_month()) ->> 'pending_paise', '550000', 'the reversed advance no longer counts');

-- Ending (D3)
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select is((public.end_employment(pg_temp.emp(), pg_temp.this_month() + 9, false) ->> 'active_days')::int, 10,
  'the helper previews leaving on the 10th: 10 days are paid');
select is((select status::text from public.employments where id = pg_temp.emp()), 'active', 'a preview changes nothing');
select throws_ok($$ select public.end_employment(pg_temp.emp(), pg_temp.last_month(), true) $$, 'P0001', 'month_settled',
  'cannot end inside a settled month');
select lives_ok($$ select public.end_employment(pg_temp.emp(), pg_temp.this_month() + 9, true) $$, 'the helper confirms');
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select status::text from public.employments where id = pg_temp.emp()), 'ended', 'the employment has ended');
select is((select count(*)::int from public.notifications where type = 'employment_ended'), 1, 'the owner is told');
select lives_ok($$ select public.record_payment(pg_temp.emp(), pg_temp.this_month(), 1000, (now() at time zone 'Asia/Kolkata')::date, 'cash', 'salary', 'final') $$,
  'the final month can still be paid');
select is((select count(*)::int from public.my_salary_overview(pg_temp.this_month())), 1, 'the overview lists it this month');

select * from finish();
rollback;
