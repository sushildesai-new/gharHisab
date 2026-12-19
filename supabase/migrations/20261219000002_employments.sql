-- Employments, agreements, invitations, notifications, audit events.

create table public.employments (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id),
  owner_id uuid not null references public.profiles (id),
  helper_id uuid references public.profiles (id),
  helper_phone text not null check (private.is_valid_phone(helper_phone)),
  -- The name the owner uses for the helper. Shown to the owner only.
  helper_display_name text not null check (char_length(btrim(helper_display_name)) between 1 and 80),
  work_type public.work_type not null,
  work_type_other text check (work_type_other is null or char_length(btrim(work_type_other)) between 1 and 60),
  start_date date not null,
  end_date date,
  status public.employment_status not null default 'invited',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employment_not_self check (helper_id is null or helper_id <> owner_id),
  constraint employment_other_text check ((work_type = 'other') = (work_type_other is not null)),
  constraint employment_end_after_start check (end_date is null or end_date >= start_date),
  constraint employment_active_has_helper check (status not in ('active', 'ended') or helper_id is not null)
);
create index employments_owner_idx on public.employments (owner_id);
create index employments_helper_idx on public.employments (helper_id);
create index employments_phone_idx on public.employments (helper_phone);
-- One live employment per household + helper + kind of work.
create unique index employments_one_live on public.employments (household_id, helper_phone, work_type)
  where status in ('invited', 'active');

create trigger employments_touch before update on public.employments
  for each row execute function private.touch_updated_at();

-- Versioned agreements. Never updated in place except for status/acknowledgement fields.
create table public.agreements (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references public.employments (id) on delete cascade,
  version int not null check (version >= 1),
  monthly_salary_paise bigint not null check (monthly_salary_paise between 100 and 100000000),
  weekly_off_days smallint[] not null default '{}'
    check (weekly_off_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[] and cardinality(weekly_off_days) <= 6),
  payment_due_day smallint not null check (payment_due_day between 1 and 31),
  effective_from date not null,
  status public.agreement_status not null default 'proposed',
  proposed_by uuid not null references public.profiles (id),
  owner_ack_at timestamptz,
  helper_ack_at timestamptz,
  created_at timestamptz not null default now(),
  unique (employment_id, version)
);
create index agreements_employment_idx on public.agreements (employment_id);
create unique index agreements_one_active_per_date on public.agreements (employment_id, effective_from)
  where status = 'active';

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null unique references public.employments (id) on delete cascade,
  phone text not null check (private.is_valid_phone(phone)),
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,
  created_by uuid not null references public.profiles (id),
  responded_by uuid references public.profiles (id),
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitations_phone_pending_idx on public.invitations (phone) where status = 'pending';
create index invitations_creator_idx on public.invitations (created_by, created_at);

-- In-app notification centre. The text is built in the app from `type` + `params` (i18n).
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  params jsonb not null default '{}',
  employment_id uuid references public.employments (id) on delete cascade,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);

-- Append-only audit trail. Keep personal data out of before/after.
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid references public.employments (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_employment_idx on public.audit_events (employment_id, created_at);

-- Internal writers used by the RPC functions.
create function private.notify(
  recipient uuid, kind text, params jsonb, emp uuid, entity_type text, entity_id uuid
) returns void
language sql security definer
set search_path = ''
as $$
  insert into public.notifications (recipient_id, type, params, employment_id, entity_type, entity_id)
  values (recipient, kind, coalesce(params, '{}'), emp, entity_type, entity_id)
$$;

create function private.audit(
  emp uuid, entity_type text, entity_id uuid, action text, before jsonb, after jsonb
) returns void
language sql security definer
set search_path = ''
as $$
  insert into public.audit_events (employment_id, actor_id, entity_type, entity_id, action, before, after)
  values (emp, auth.uid(), entity_type, entity_id, action, before, after)
$$;

-- Is the caller the owner / the helper / either party of an employment? Used by RLS policies.
create function private.is_owner(emp uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$ select exists (select 1 from public.employments e where e.id = emp and e.owner_id = auth.uid()) $$;

create function private.is_party(emp uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.employments e
    where e.id = emp and (e.owner_id = auth.uid() or e.helper_id = auth.uid())
  )
$$;

grant execute on function private.is_owner(uuid), private.is_party(uuid) to authenticated;
