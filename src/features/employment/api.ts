import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/session';
import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type WorkType = Database['public']['Enums']['work_type'];
export type EmploymentStatus = Database['public']['Enums']['employment_status'];

/** One row of my_employments(), with the nullability the SQL actually has. */
export interface MyEmployment {
  employmentId: string;
  myRole: 'owner' | 'helper';
  status: EmploymentStatus;
  counterpartName: string;
  householdName: string;
  /** Owners only. */
  helperPhone: string | null;
  workType: WorkType;
  workTypeOther: string | null;
  startDate: ISODate;
  endDate: ISODate | null;
  monthlySalaryPaise: number | null;
  weeklyOffDays: Weekday[];
  paymentDueDay: number | null;
  /** The next agreed (accepted) change, if one starts after today. */
  nextEffectiveFrom: ISODate | null;
  nextMonthlySalaryPaise: number | null;
  /** New terms are waiting for the helper's answer. */
  hasPendingChange: boolean;
}

type Row = Database['public']['Functions']['my_employments']['Returns'][number];

function fromRow(r: Row): MyEmployment {
  return {
    employmentId: r.employment_id,
    myRole: r.my_role,
    status: r.status,
    counterpartName: r.counterpart_name,
    householdName: r.household_name,
    helperPhone: r.helper_phone ?? null,
    workType: r.work_type,
    workTypeOther: r.work_type_other ?? null,
    startDate: r.start_date,
    endDate: r.end_date ?? null,
    monthlySalaryPaise: r.monthly_salary_paise ?? null,
    weeklyOffDays: (r.weekly_off_days ?? []) as Weekday[],
    paymentDueDay: r.payment_due_day ?? null,
    nextEffectiveFrom: r.next_effective_from ?? null,
    nextMonthlySalaryPaise: r.next_monthly_salary_paise ?? null,
    hasPendingChange: r.has_pending_change ?? false,
  };
}

export const employmentKeys = {
  mine: (uid: string | null) => ['employments', uid] as const,
};

export function useMyEmployments() {
  const uid = useUserId();
  return useQuery({
    queryKey: employmentKeys.mine(uid),
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_employments');
      if (error) throw error;
      return (data ?? []).map(fromRow);
    },
  });
}

/** My employments in one role. */
export function useEmploymentsAs(role: 'owner' | 'helper') {
  const query = useMyEmployments();
  return { ...query, data: query.data?.filter((e) => e.myRole === role) };
}

export function useEmployment(employmentId: string | undefined) {
  const query = useMyEmployments();
  return { ...query, data: query.data?.find((e) => e.employmentId === employmentId) };
}

export interface NewEmploymentInput {
  helperName: string;
  helperPhone: string | null;
  workType: WorkType;
  workTypeOther: string;
  startDate: ISODate;
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  paymentDueDay: number;
}

export function useCreateEmployment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewEmploymentInput) => {
      const { data, error } = await supabase.rpc('create_employment_with_invite', {
        p_helper_name: input.helperName,
        p_helper_phone: input.helperPhone ?? '', // empty = none (the server trims it to null)
        p_work_type: input.workType,
        p_work_type_other: input.workType === 'other' ? input.workTypeOther : '',
        p_start_date: input.startDate,
        p_monthly_salary_paise: input.monthlySalaryPaise,
        p_weekly_off_days: input.weeklyOffDays,
        p_payment_due_day: input.paymentDueDay,
      });
      if (error) throw error;
      return data as { employment_id: string; invitation_id: string; code: string };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['inviteCode', data.employment_id], data.code);
      queryClient.invalidateQueries({ queryKey: ['employments'] });
    },
  });
}

export function useCancelInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (employmentId: string) => {
      const { error } = await supabase.rpc('cancel_invitation', { p_employment_id: employmentId });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employments'] }),
  });
}

/**
 * Total monthly salary on a given date (e.g. the 1st of next month), counting agreed changes
 * that have started by then. Only active employments count.
 */
export function totalOn(employments: readonly MyEmployment[], date: ISODate): number {
  return employments
    .filter((e) => e.status === 'active')
    .reduce((sum, e) => {
      const next = e.nextEffectiveFrom && e.nextEffectiveFrom <= date ? e.nextMonthlySalaryPaise : null;
      return sum + (next ?? e.monthlySalaryPaise ?? 0);
    }, 0);
}
