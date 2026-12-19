-- my_employments also returns the next agreed change (an accepted version that starts after
-- today), so lists and totals can show "₹5,500 from 1 Jan" instead of looking unchanged.
-- The return type changes, so the function is dropped and recreated.

drop function public.my_employments();

create function public.my_employments()
returns table (
  employment_id uuid,
  my_role public.app_view,
  status public.employment_status,
  counterpart_name text,
  household_name text,
  helper_phone text,
  work_type public.work_type,
  work_type_other text,
  start_date date,
  end_date date,
  agreement_id uuid,
  agreement_status public.agreement_status,
  monthly_salary_paise bigint,
  weekly_off_days smallint[],
  payment_due_day smallint,
  next_effective_from date,
  next_monthly_salary_paise bigint,
  has_pending_change boolean,
  created_at timestamptz
)
language sql stable security definer
set search_path = ''
as $$
  select e.id,
         case when e.owner_id = auth.uid() then 'owner' else 'helper' end::public.app_view,
         e.status,
         case when e.owner_id = auth.uid() then e.helper_display_name else coalesce(op.full_name, '') end,
         h.name,
         case when e.owner_id = auth.uid() then e.helper_phone end,
         e.work_type, e.work_type_other, e.start_date, e.end_date,
         a.id, a.status, a.monthly_salary_paise, a.weekly_off_days, a.payment_due_day,
         n.effective_from, n.monthly_salary_paise,
         exists (select 1 from public.agreements p
                 where p.employment_id = e.id and p.status = 'proposed' and p.version > 1),
         e.created_at
  from public.employments e
  join public.households h on h.id = e.household_id
  join public.profiles op on op.id = e.owner_id
  -- Current terms: the latest active version in force today; for invitations, the proposed v1.
  left join lateral (
    select ag.* from public.agreements ag
    where ag.employment_id = e.id
      and (ag.status = 'active' and ag.effective_from <= greatest(private.today(), e.start_date)
           or (e.status = 'invited' and ag.version = 1))
    order by ag.effective_from desc, ag.version desc
    limit 1
  ) a on true
  -- Next agreed change: the earliest active version that starts after the current one.
  left join lateral (
    select ag.effective_from, ag.monthly_salary_paise from public.agreements ag
    where ag.employment_id = e.id and ag.status = 'active'
      and ag.effective_from > greatest(private.today(), e.start_date)
    order by ag.effective_from
    limit 1
  ) n on true
  where (e.owner_id = auth.uid() or e.helper_id = auth.uid())
    and e.status in ('invited', 'active', 'ended')
  order by e.created_at desc
$$;

revoke execute on function public.my_employments() from public, anon;
grant execute on function public.my_employments() to authenticated;
