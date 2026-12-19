-- P1: invitations flow and cross-house isolation (plan-v1.md §7).
-- Cast: owner A, owner B, helper H (works for both), stranger S (no invitation).
begin;
select plan(49);

-- ---------------------------------------------------------------------------
-- Setup (as postgres): four verified phone users. The trigger creates their profiles.
-- ---------------------------------------------------------------------------
insert into auth.users (id, phone, phone_confirmed_at, aud, role) values
  ('a0000000-0000-0000-0000-00000000000a', '918000000001', now(), 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-00000000000b', '918000000002', now(), 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-00000000000c', '918000000003', now(), 'authenticated', 'authenticated'),
  ('d0000000-0000-0000-0000-00000000000d', '918000000004', now(), 'authenticated', 'authenticated');
update public.profiles set full_name = 'Rahul' where phone = '+918000000001';
update public.profiles set full_name = 'Priya' where phone = '+918000000002';

select is((select count(*)::int from public.profiles where phone like '+9180000000%'), 4,
  'sign-up trigger creates a profile with an E.164 phone');

-- Helpers to switch the signed-in user inside this transaction.
create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.logout() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.login(uuid), pg_temp.logout() to authenticated;

-- Shared invite arguments: ₹5,000, Sunday off, pay by the 5th, starting today.
create function pg_temp.invite(phone text, wt public.work_type default 'cooking') returns uuid language sql as $$
  select (public.create_employment_with_invite(
    'Lakshmi', phone, wt, null, (now() at time zone 'Asia/Kolkata')::date,
    500000, array[0]::smallint[], 5::smallint) ->> 'employment_id')::uuid
$$;
grant execute on function pg_temp.invite(text, public.work_type) to authenticated;

-- ---------------------------------------------------------------------------
-- Owner A invites H
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
insert into ids values ('emp_a', pg_temp.invite('+918000000003'));
select isnt((select id from ids where name = 'emp_a'), null, 'A creates an employment with an invitation');

select is((select status::text from public.employments where id = (select id from ids where name = 'emp_a')),
  'invited', 'new employment is invited');
select is((select status::text from public.agreements where employment_id = (select id from ids where name = 'emp_a')),
  'proposed', 'agreement v1 is proposed until the helper accepts');
select is((select count(*)::int from public.households), 1, 'a default household was created for A');

select throws_ok($$ select pg_temp.invite('+918000000003') $$, 'P0001', 'already_added',
  'cannot add the same helper for the same work twice');
select lives_ok($$ insert into ids values ('emp_a_clean', pg_temp.invite('+918000000003', 'cleaning')) $$,
  'the same helper can be added for different work');
select throws_ok($$ select pg_temp.invite('+918000000001') $$, 'P0001', 'cannot_invite_self',
  'owner cannot invite their own number');
select throws_ok($$ select pg_temp.invite('9000000003') $$, 'P0001', 'invalid_phone', 'phone must be +91 E.164');
select throws_ok($$ select pg_temp.invite('+915000000003') $$, 'P0001', 'invalid_phone', 'Indian mobiles start 6-9');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', '+919111111111', 'cooking', null,
    (now() at time zone 'Asia/Kolkata')::date, 0, array[0]::smallint[], 5::smallint) $$,
  'P0001', 'invalid_salary', 'salary must be positive');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', '+919111111111', 'other', '  ',
    (now() at time zone 'Asia/Kolkata')::date, 500000, array[0]::smallint[], 5::smallint) $$,
  'P0001', 'work_type_other_required', '"other" work needs a description');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', '+919111111111', 'cooking', null,
    (now() at time zone 'Asia/Kolkata')::date - 400, 500000, array[0]::smallint[], 5::smallint) $$,
  'P0001', 'invalid_start_date', 'start date cannot be far in the past');
select throws_ok($$
  select public.create_employment_with_invite('Lakshmi', '+919111111111', 'cooking', null,
    (now() at time zone 'Asia/Kolkata')::date, 500000, array[0,1,2,3,4,5,6]::smallint[], 5::smallint) $$,
  'P0001', 'invalid_weekly_off', 'at least one working day per week');
-- An invitation to someone without an account (used for the cancel test).
insert into ids values ('emp_a_new', pg_temp.invite('+919777777777'));

-- ---------------------------------------------------------------------------
-- Owner B invites H
-- ---------------------------------------------------------------------------
select pg_temp.login('b0000000-0000-0000-0000-00000000000b');
insert into ids values ('emp_b', pg_temp.invite('+918000000003'));
select isnt((select id from ids where name = 'emp_b'), null, 'B invites the same helper');

-- ---------------------------------------------------------------------------
-- Helper H sees and answers invitations
-- ---------------------------------------------------------------------------
select pg_temp.login('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.my_pending_invitations()), 3, 'H sees all three invitations');
select is((select owner_name from public.my_pending_invitations() where employment_id = (select id from ids where name = 'emp_b')),
  'Priya', 'invitation shows the owner name');
select is((select count(*)::int from public.notifications where type = 'invitation_received'), 3,
  'H was notified of each invitation in the app');
select is((select count(*)::int from public.employments), 0, 'before accepting, H cannot read the employments');

select lives_ok($$ select public.respond_invitation(
    (select invitation_id from public.my_pending_invitations() where employment_id = (select id from ids where name = 'emp_a')), true) $$,
  'H accepts A''s invitation');
select lives_ok($$ select public.respond_invitation(
    (select invitation_id from public.my_pending_invitations() where employment_id = (select id from ids where name = 'emp_b')), true) $$,
  'H accepts B''s invitation');
select lives_ok($$ select public.respond_invitation(
    (select invitation_id from public.my_pending_invitations() where employment_id = (select id from ids where name = 'emp_a_clean')), false) $$,
  'H declines A''s cleaning invitation');

select is((select count(*)::int from public.my_pending_invitations()), 0, 'no invitations left');
select is((select count(*)::int from public.employments where status = 'active'), 2, 'H now sees two active employments');
select is((select count(*)::int from public.my_employments()), 2, 'my_employments lists both houses for H');
select is((select string_agg(counterpart_name, ',' order by counterpart_name) from public.my_employments()),
  'Priya,Rahul', 'H sees each owner''s name');
select is((select count(*)::int from public.my_employments() where helper_phone is not null), 0,
  'helpers are not sent phone numbers');
select is((select count(*)::int from public.agreements where status = 'active' and helper_ack_at is not null), 2,
  'accepting activates and acknowledges agreement v1');

-- Re-answering, or answering someone else's invitation, fails.
select throws_ok($$ select public.respond_invitation(gen_random_uuid(), true) $$, 'P0001', 'invitation_not_found',
  'a missing invitation is not found');

-- ---------------------------------------------------------------------------
-- Stranger S cannot see or take invitations
-- ---------------------------------------------------------------------------
select pg_temp.logout();
insert into ids select 'inv_a_new', id from public.invitations where employment_id = (select id from ids where name = 'emp_a_new');
insert into ids select 'inv_a', id from public.invitations where employment_id = (select id from ids where name = 'emp_a');
select pg_temp.login('d0000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.my_pending_invitations()), 0, 'S sees no invitations');
select throws_ok(format($$ select public.respond_invitation('%s', true) $$, (select id from ids where name = 'inv_a_new')),
  'P0001', 'invitation_not_found', 'S cannot accept an invitation for another phone');
select throws_ok(format($$ select public.respond_invitation('%s', true) $$, (select id from ids where name = 'inv_a')),
  'P0001', 'invitation_not_found', 'S cannot take over an accepted invitation');

-- ---------------------------------------------------------------------------
-- Owner A: isolation from owner B
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.employments where owner_id <> auth.uid()), 0, 'A cannot read B''s employment');
select is((select count(*)::int from public.agreements where employment_id = (select id from ids where name = 'emp_b')), 0,
  'A cannot read B''s agreement');
select is((select count(*)::int from public.invitations where employment_id = (select id from ids where name = 'emp_b')), 0,
  'A cannot read B''s invitation');
select is((select count(*)::int from public.audit_events where employment_id = (select id from ids where name = 'emp_b')), 0,
  'A cannot read B''s audit trail');
select is((select count(*)::int from public.profiles), 1, 'A can read only their own profile');
select is((select count(*)::int from public.households where owner_id <> auth.uid()), 0, 'A cannot read B''s household');
select is((select count(*)::int from public.my_employments() where counterpart_name = 'Priya'), 0,
  'A''s list never mentions B');
select is((select count(*)::int from public.notifications where type = 'invitation_accepted'), 1,
  'A was told the invitation was accepted');

-- Direct writes are blocked: everything goes through RPC functions.
select throws_ok($$ insert into public.households (owner_id) values (auth.uid()) $$, '42501', null,
  'direct insert is denied');
select throws_ok(format($$ update public.employments set status = 'ended' where id = '%s' $$, (select id from ids where name = 'emp_a')),
  '42501', null, 'direct update of an employment is denied');
select throws_ok($$ delete from public.agreements $$, '42501', null, 'direct delete is denied');
select throws_ok($$ update public.profiles set phone = '+919999999999' $$, '42501', null, 'phone cannot be changed');
select lives_ok($$ update public.profiles set full_name = 'Rahul S' where id = auth.uid() $$, 'own name can be changed');

-- Cancel
select lives_ok(format($$ select public.cancel_invitation('%s') $$, (select id from ids where name = 'emp_a_new')),
  'A cancels an unanswered invitation');
select throws_ok(format($$ select public.cancel_invitation('%s') $$, (select id from ids where name = 'emp_a')),
  'P0001', 'invitation_not_pending', 'an accepted invitation cannot be cancelled');

-- Owner B cannot cancel A's invitation.
select pg_temp.login('b0000000-0000-0000-0000-00000000000b');
select throws_ok(format($$ select public.cancel_invitation('%s') $$, (select id from ids where name = 'emp_a_clean')),
  'P0001', 'not_found', 'B cannot touch A''s employment');

-- Anonymous users can read nothing.
select pg_temp.logout();
select set_config('role', 'anon', true);
select throws_ok($$ select * from public.employments $$, '42501', null, 'anon cannot read employments');

select * from finish();
rollback;
