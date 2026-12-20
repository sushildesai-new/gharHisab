-- P1 (revised): invitations by code, sign-up profiles, and cross-house isolation (plan-v1.md §7).
-- Cast: owner A, owner B, helper H (works for both), stranger S (no code).
begin;
select plan(58);

-- ---------------------------------------------------------------------------
-- Setup (as postgres). The trigger creates profiles from what sign-up passes in.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a0000000-0000-0000-0000-00000000000a', 't010_rahul@users.gharhisab.app', '{"username":"T010_Rahul"}', 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-00000000000b', 't010_b@example.com', '{"full_name":"Priya from Google"}', 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-00000000000c', 't010_helper@users.gharhisab.app', '{"username":"t010_helper"}', 'authenticated', 'authenticated'),
  ('d0000000-0000-0000-0000-00000000000d', 't010_stranger@users.gharhisab.app', '{"username":"bad name!"}', 'authenticated', 'authenticated');

select is((select count(*)::int from public.profiles where id in ('a0000000-0000-0000-0000-00000000000a',
  'b0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000c', 'd0000000-0000-0000-0000-00000000000d')), 4,
  'every sign-up gets a profile, phone or not');
select is((select username from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'), 't010_rahul',
  'the username is stored in lower case');
select is((select full_name from public.profiles where id = 'b0000000-0000-0000-0000-00000000000b'), 'Priya from Google',
  'a Google/Apple name pre-fills the profile');
select is((select username from public.profiles where id = 'd0000000-0000-0000-0000-00000000000d'), null,
  'an invalid username is not stored');
update public.profiles set full_name = 'Rahul' where id = 'a0000000-0000-0000-0000-00000000000a';
update public.profiles set full_name = 'Priya' where id = 'b0000000-0000-0000-0000-00000000000b';

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.logout() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.login(uuid), pg_temp.logout() to authenticated;

-- ₹5,000, Sunday off, pay by the 5th, starting today. Returns {employment_id, invitation_id, code}.
create function pg_temp.invite(phone text, wt public.work_type default 'cooking') returns jsonb language sql as $$
  select public.create_employment_with_invite(
    'Lakshmi', phone, wt, null, (now() at time zone 'Asia/Kolkata')::date,
    500000, array[0]::smallint[], 5::smallint)
$$;
grant execute on function pg_temp.invite(text, public.work_type) to authenticated;
create temp table ids (name text primary key, id uuid, code text);
grant all on ids to authenticated;
create function pg_temp.id(n text) returns uuid language sql as $$ select id from ids where name = n $$;
create function pg_temp.code(n text) returns text language sql as $$ select code from ids where name = n $$;
create function pg_temp.keep(n text, j jsonb) returns void language sql as $$
  insert into ids values (n, (j ->> 'employment_id')::uuid, j ->> 'code') $$;
grant execute on function pg_temp.id(text), pg_temp.code(text), pg_temp.keep(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Owner A invites H (with and without a phone number)
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select pg_temp.keep('emp_a', pg_temp.invite('+918000000003'));
select ok(pg_temp.code('emp_a') ~ '^[A-HJKMNP-Z2-9]{6}$', 'the owner gets a 6-character code without look-alikes');
select is((select status::text from public.employments where id = pg_temp.id('emp_a')), 'invited', 'new employment is invited');
select is((select status::text from public.agreements where employment_id = pg_temp.id('emp_a')), 'proposed',
  'agreement v1 is proposed until the helper accepts');
select is((select count(*)::int from public.households), 1, 'a default household was created for A');
select is(public.invitation_code(pg_temp.id('emp_a')), pg_temp.code('emp_a'), 'the owner can see the code again later');

select throws_ok($$ select pg_temp.invite('+918000000003') $$, 'P0001', 'already_added',
  'cannot add the same phone for the same work twice');
select lives_ok($$ select pg_temp.keep('emp_a_clean', pg_temp.invite('+918000000003', 'cleaning')) $$,
  'the same helper can be added for different work');
select lives_ok($$ select pg_temp.keep('emp_a_nophone', pg_temp.invite(null, 'childcare')) $$,
  'a phone number is optional');
select throws_ok($$ select pg_temp.invite('9000000003') $$, 'P0001', 'invalid_phone', 'a given phone must be +91 E.164');
select throws_ok($$ select pg_temp.invite('+915000000003') $$, 'P0001', 'invalid_phone', 'Indian mobiles start 6-9');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', null, 'cooking', null,
    (now() at time zone 'Asia/Kolkata')::date, 0, array[0]::smallint[], 5::smallint) $$,
  'P0001', 'invalid_salary', 'salary must be positive');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', null, 'other', '  ',
    (now() at time zone 'Asia/Kolkata')::date, 500000, array[0]::smallint[], 5::smallint) $$,
  'P0001', 'work_type_other_required', '"other" work needs a description');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', null, 'cooking', null,
    (now() at time zone 'Asia/Kolkata')::date - 400, 500000, array[0]::smallint[], 5::smallint) $$,
  'P0001', 'invalid_start_date', 'start date cannot be far in the past');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', null, 'cooking', null,
    (now() at time zone 'Asia/Kolkata')::date, 500000, array[0,1,2,3,4,5,6]::smallint[], 5::smallint) $$,
  'P0001', 'invalid_weekly_off', 'at least one working day per week');
select pg_temp.keep('emp_a_new', pg_temp.invite('+919777777777', 'elder_care'));
select is((select count(*)::int from public.find_invitation(pg_temp.code('emp_a'))), 0,
  'the owner cannot use their own code');

-- A replaces a code: the old one stops working.
insert into ids values ('old_code', null, pg_temp.code('emp_a_new'));
update ids set code = public.renew_invitation_code(pg_temp.id('emp_a_new')) where name = 'emp_a_new';
select isnt(pg_temp.code('emp_a_new'), pg_temp.code('old_code'), 'renewing gives a new code');

-- ---------------------------------------------------------------------------
-- Owner B invites H
-- ---------------------------------------------------------------------------
select pg_temp.login('b0000000-0000-0000-0000-00000000000b');
select pg_temp.keep('emp_b', pg_temp.invite('+918000000003'));
select throws_ok(format($$ select public.renew_invitation_code('%s') $$, pg_temp.id('emp_a_new')), 'P0001', 'not_found',
  'B cannot renew A''s code');

-- ---------------------------------------------------------------------------
-- Helper H uses codes
-- ---------------------------------------------------------------------------
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select is((select owner_name from public.find_invitation(pg_temp.code('emp_b'))), 'Priya',
  'a code shows who the invitation is from');
select is((select monthly_salary_paise from public.find_invitation(lower(pg_temp.code('emp_a')))), 500000::bigint,
  'codes work in lower case too');
select is((select count(*)::int from public.find_invitation(pg_temp.code('old_code'))), 0,
  'a replaced code no longer works');
select is((select count(*)::int from public.employments), 0, 'before accepting, H cannot read the employments');
select is((select count(*)::int from public.invitations), 0, 'H cannot read invitations (or their codes) directly');

select isnt(public.respond_invitation(pg_temp.code('emp_a'), true), null, 'H accepts A''s invitation');
select isnt(public.respond_invitation(pg_temp.code('emp_b'), true), null, 'H accepts B''s invitation');
select isnt(public.respond_invitation(pg_temp.code('emp_a_clean'), false), null, 'H declines A''s cleaning invitation');
select is(public.respond_invitation(pg_temp.code('emp_a'), true), null, 'a used code no longer works');

select is((select count(*)::int from public.employments where status = 'active'), 2, 'H now sees two active employments');
select is((select string_agg(counterpart_name, ',' order by counterpart_name) from public.my_employments()),
  'Priya,Rahul', 'H sees each owner''s name');
select is((select count(*)::int from public.my_employments() where helper_phone is not null), 0,
  'helpers are not sent phone numbers');
select is((select count(*)::int from public.agreements where status = 'active' and helper_ack_at is not null), 2,
  'accepting activates and acknowledges agreement v1');

-- ---------------------------------------------------------------------------
-- Stranger S: wrong guesses are counted and then blocked
-- ---------------------------------------------------------------------------
select pg_temp.login('d0000000-0000-0000-0000-00000000000d');
select is(public.respond_invitation('ZZZZZZ', true), null, 'a wrong code is simply not found');
select is((select count(*)::int from public.find_invitation('ZZZZZY')), 0, 'and not found when previewing');
select pg_temp.logout();
select is((select count(*)::int from private.invite_attempts where user_id = 'd0000000-0000-0000-0000-00000000000d'), 2,
  'both wrong tries were counted');
insert into private.invite_attempts (user_id) select 'd0000000-0000-0000-0000-00000000000d' from generate_series(1, 8);
select pg_temp.login('d0000000-0000-0000-0000-00000000000d');
select throws_ok(format($$ select * from public.find_invitation('%s') $$, pg_temp.code('emp_a_new')),
  'P0001', 'too_many_attempts', 'after 10 wrong tries in an hour even a right code is refused');

-- ---------------------------------------------------------------------------
-- Profile: phone is free text (validated), recovery email is private
-- ---------------------------------------------------------------------------
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select lives_ok($$ update public.profiles set phone = '+918000000003' where id = auth.uid() $$, 'a helper can add a mobile number');
select throws_ok($$ update public.profiles set phone = '12345' where id = auth.uid() $$, '23514', null,
  'an invalid mobile number is refused');
select throws_ok($$ update public.profiles set username = 'other' where id = auth.uid() $$, '42501', null,
  'the username cannot be changed');
select lives_ok($$ select public.set_recovery_email(' Lakshmi@Example.com ') $$, 'a recovery email can be set');
select is(public.my_recovery_email(), 'lakshmi@example.com', 'and read back by its owner');
select throws_ok($$ select public.set_recovery_email('not-an-email') $$, 'P0001', 'invalid_email', 'it must look like an email');
select throws_ok($$ select * from private.account_recovery $$, '42501', null, 'nobody can read recovery emails directly');

-- ---------------------------------------------------------------------------
-- Owner A: isolation from owner B
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.employments where owner_id <> auth.uid()), 0, 'A cannot read B''s employment');
select is((select count(*)::int from public.agreements where employment_id = pg_temp.id('emp_b')), 0,
  'A cannot read B''s agreement');
select is((select count(*)::int from public.invitations where employment_id = pg_temp.id('emp_b')), 0,
  'A cannot read B''s invitation');
select is(public.invitation_code(pg_temp.id('emp_b')), null, 'or B''s code');
select is((select count(*)::int from public.profiles), 1, 'A can read only their own profile');
select is(public.my_recovery_email(), null, 'A cannot see anyone else''s recovery email');
select is((select count(*)::int from public.notifications where type = 'invitation_accepted'), 1,
  'A was told the invitation was accepted');

select throws_ok($$ insert into public.households (owner_id) values (auth.uid()) $$, '42501', null, 'direct insert is denied');
select throws_ok(format($$ update public.employments set status = 'ended' where id = '%s' $$, pg_temp.id('emp_a')),
  '42501', null, 'direct update of an employment is denied');

select lives_ok(format($$ select public.cancel_invitation('%s') $$, pg_temp.id('emp_a_new')), 'A cancels an unanswered invitation');
select throws_ok(format($$ select public.cancel_invitation('%s') $$, pg_temp.id('emp_a')),
  'P0001', 'invitation_not_pending', 'an accepted invitation cannot be cancelled');

select pg_temp.logout();
select set_config('role', 'anon', true);
select throws_ok($$ select * from public.employments $$, '42501', null, 'anon cannot read employments');
select throws_ok($$ select * from public.find_invitation('ABCDEF') $$, '42501', null, 'anon cannot try codes');

select * from finish();
rollback;
