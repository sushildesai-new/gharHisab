-- Smoke test: the pgTAP runner works. Real RLS/RPC suites arrive in P1.
begin;
select plan(1);
select has_schema('public', 'public schema exists');
select * from finish();
rollback;
