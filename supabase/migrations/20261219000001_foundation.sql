-- GharHisab P1 foundation: enums, private helpers, profiles, households.
-- Access model (plan-v1.md §7): the app may only SELECT, through RLS. All writes go
-- through SECURITY DEFINER functions in `public` that check auth.uid().

-- ---------------------------------------------------------------------------
-- Lock down default privileges: tables created from now on grant nothing to the API roles
-- unless a migration grants it explicitly.
-- ---------------------------------------------------------------------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Internal helpers live in `private`, which the REST API does not expose.
create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.work_type as enum ('cleaning', 'cooking', 'childcare', 'elder_care', 'other');
create type public.employment_status as enum ('invited', 'active', 'ended', 'declined', 'cancelled');
create type public.invitation_status as enum ('pending', 'accepted', 'declined', 'expired', 'cancelled');
create type public.agreement_status as enum ('proposed', 'active', 'superseded', 'declined', 'withdrawn');
create type public.app_view as enum ('owner', 'helper');

-- ---------------------------------------------------------------------------
-- Private helpers
-- ---------------------------------------------------------------------------

-- Today's date in India. Every "today" rule uses this, never the server's local date.
create function private.today() returns date
language sql stable
set search_path = ''
as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- The caller's verified phone in E.164 (+919876543210), or null if not verified.
create function private.current_phone() returns text
language sql stable security definer
set search_path = ''
as $$
  select case when u.phone_confirmed_at is not null and coalesce(u.phone, '') <> ''
              then '+' || ltrim(u.phone, '+') end
  from auth.users u
  where u.id = auth.uid()
$$;

-- India mobile numbers only for the MVP: +91 followed by 10 digits starting 6-9.
create function private.is_valid_phone(p text) returns boolean
language sql immutable
set search_path = ''
as $$ select p ~ '^\+91[6-9][0-9]{9}$' $$;

create function private.raise_error(code text) returns void
language plpgsql
set search_path = ''
as $$ begin raise exception using message = code, errcode = 'P0001'; end $$;

create function private.touch_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------------
-- profiles: one per auth user, created automatically on sign-up.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(btrim(full_name)) between 1 and 80),
  phone text not null unique,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'kn', 'hi')),
  default_view public.app_view,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

create function private.handle_new_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if coalesce(new.phone, '') <> '' then
    insert into public.profiles (id, phone) values (new.id, '+' || ltrim(new.phone, '+'))
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- households: MVP gives each owner one default household, created on first use.
-- ---------------------------------------------------------------------------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null default 'Home' check (char_length(btrim(name)) between 1 and 60),
  address_label text check (address_label is null or char_length(address_label) <= 120),
  created_at timestamptz not null default now()
);
create index households_owner_idx on public.households (owner_id);
