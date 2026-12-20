-- P2: agreement changes need the helper's acceptance (rule D6).
begin;
select plan(31);

insert into auth.users (id, phone, phone_confirmed_at, aud, role) values
  ('a0000000-0000-0000-0000-00000000000a', '918000000001', now(), 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-00000000000b', '918000000002', now(), 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-00000000000c', '918000000003', now(), 'authenticated', 'authenticated');

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Asia/Kolkata')::date $$;
create function pg_temp.next_month() returns date language sql as $$
  select (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date) + interval '1 month')::date $$;
create function pg_temp.this_month() returns date language sql as $$
  select date_trunc('month', (now() at time zone 'Asia/Kolkata')::date)::date $$;
grant execute on function pg_temp.login(uuid), pg_temp.today(), pg_temp.next_month(), pg_temp.this_month() to authenticated;
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;

-- A employs H from the 1st of this month at ₹5,000, Sunday off, pay by the 5th.
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('emp', (public.create_employment_with_invite('Lakshmi', '+918000000003', 'cooking', null,
  pg_temp.this_month(), 500000, array[0]::smallint[], 5::smallint) ->> 'employment_id')::uuid);
select set_config('test.code', (select code from public.invitations order by created_at desc limit 1), true);
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select public.respond_invitation(current_setting('test.code'), true);

-- ---------------------------------------------------------------------------
-- Owner proposes
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
create function pg_temp.propose(salary bigint, eff date, offs smallint[] default array[0]::smallint[], pay smallint default 5)
returns uuid language sql as $$
  select public.propose_agreement((select id from ids where name = 'emp'), salary, offs, pay, eff) $$;
grant execute on function pg_temp.propose(bigint, date, smallint[], smallint) to authenticated;

select throws_ok($$ select pg_temp.propose(500000, pg_temp.next_month()) $$, 'P0001', 'no_change',
  'a proposal must change something');
select throws_ok($$ select pg_temp.propose(600000, (pg_temp.this_month() - 1)) $$, 'P0001', 'invalid_effective_date',
  'cannot change an earlier month');
select throws_ok($$ select pg_temp.propose(600000, pg_temp.today() + 400) $$, 'P0001', 'invalid_effective_date',
  'cannot propose more than a year ahead');
select throws_ok($$ select pg_temp.propose(0, pg_temp.next_month()) $$, 'P0001', 'invalid_salary', 'salary is validated');

insert into ids values ('p1', pg_temp.propose(550000, pg_temp.next_month()));
select is((select status::text from public.agreements where id = (select id from ids where name = 'p1')), 'proposed',
  'proposal starts as proposed');
select is((select version from public.agreements where id = (select id from ids where name = 'p1')), 2, 'it is version 2');

insert into ids values ('p2', pg_temp.propose(600000, pg_temp.next_month()));
select is((select status::text from public.agreements where id = (select id from ids where name = 'p1')), 'withdrawn',
  'a newer proposal replaces the open one');
select is((select count(*)::int from public.agreements where employment_id = (select id from ids where name = 'emp') and status = 'proposed'),
  1, 'only one open proposal at a time');
select throws_ok(format($$ select public.respond_agreement('%s', true) $$, (select id from ids where name = 'p2')),
  'P0001', 'not_found', 'the owner cannot accept their own proposal');

-- Other owner and the helper cannot propose.
select pg_temp.login('b0000000-0000-0000-0000-00000000000b');
select throws_ok($$ select pg_temp.propose(700000, pg_temp.next_month()) $$, 'P0001', 'not_found', 'another owner cannot propose');
select is((select count(*)::int from public.agreements), 0, 'another owner cannot see the agreements');
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select throws_ok($$ select pg_temp.propose(700000, pg_temp.next_month()) $$, 'P0001', 'not_found', 'the helper cannot propose');

-- ---------------------------------------------------------------------------
-- Helper accepts a change that starts next month
-- ---------------------------------------------------------------------------
select is((select count(*)::int from public.notifications where type = 'agreement_proposed'), 2,
  'the helper was told about each proposal');
select is((select count(*)::int from public.agreements where status = 'proposed'), 1, 'the helper can see the proposal');
select throws_ok(format($$ select public.respond_agreement('%s', true) $$, (select id from ids where name = 'p1')),
  'P0001', 'agreement_not_pending', 'a withdrawn proposal cannot be accepted');
select lives_ok(format($$ select public.respond_agreement('%s', true) $$, (select id from ids where name = 'p2')),
  'the helper accepts');
select is((select status::text from public.agreements where id = (select id from ids where name = 'p2')), 'active',
  'accepted proposal becomes active');
select is((select count(*)::int from public.agreements where status = 'active'), 2,
  'the old version stays active until the new one starts');
select is((select monthly_salary_paise from public.my_employments()), 500000::bigint,
  'today''s terms are still the old salary');
select is((select next_monthly_salary_paise from public.my_employments()), 600000::bigint,
  'the agreed change is listed as the next salary');
select is((select next_effective_from from public.my_employments()), pg_temp.next_month(),
  'with the date it starts');
select is((select has_pending_change from public.my_employments()), false, 'nothing is waiting any more');

-- ---------------------------------------------------------------------------
-- A change that starts today, accepted, applies now; a later accepted change is replaced
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('p3', pg_temp.propose(520000, pg_temp.today(), array[0, 6]::smallint[]));
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select lives_ok(format($$ select public.respond_agreement('%s', true) $$, (select id from ids where name = 'p3')),
  'the helper accepts a change starting today');
select is((select monthly_salary_paise from public.my_employments()), 520000::bigint, 'new salary applies today');
select is((select weekly_off_days::text from public.my_employments()), '{0,6}', 'new weekly offs apply today');
select is((select status::text from public.agreements where id = (select id from ids where name = 'p2')), 'superseded',
  'the later change that was accepted earlier is replaced');

-- ---------------------------------------------------------------------------
-- Decline and withdraw
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('p4', pg_temp.propose(480000, pg_temp.next_month(), array[0, 6]::smallint[]));
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select lives_ok(format($$ select public.respond_agreement('%s', false) $$, (select id from ids where name = 'p4')),
  'the helper declines');
select is((select monthly_salary_paise from public.my_employments()), 520000::bigint, 'declining keeps the current terms');

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notifications where type in ('agreement_accepted', 'agreement_declined')), 3,
  'the owner was told about each answer');
insert into ids values ('p5', pg_temp.propose(490000, pg_temp.next_month(), array[0, 6]::smallint[]));
select lives_ok(format($$ select public.withdraw_agreement('%s') $$, (select id from ids where name = 'p5')),
  'the owner withdraws an open proposal');
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select throws_ok(format($$ select public.respond_agreement('%s', true) $$, (select id from ids where name = 'p5')),
  'P0001', 'agreement_not_pending', 'a withdrawn proposal cannot be accepted');

select * from finish();
rollback;
