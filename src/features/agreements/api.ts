import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AgreementRecord } from '@/domain/agreements';
import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import { useUserId } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type Row = Database['public']['Tables']['agreements']['Row'];

const fromRow = (r: Row): AgreementRecord & { employmentId: string } => ({
  id: r.id,
  employmentId: r.employment_id,
  version: r.version,
  status: r.status,
  effectiveFrom: r.effective_from,
  monthlySalaryPaise: r.monthly_salary_paise,
  weeklyOffDays: r.weekly_off_days as Weekday[],
  paymentDueDay: r.payment_due_day,
  createdAt: r.created_at,
});

/** Every version of one employment's agreement (RLS: only the owner and helper can read). */
export function useAgreements(employmentId: string | undefined) {
  const uid = useUserId();
  return useQuery({
    queryKey: ['agreements', uid, employmentId],
    enabled: !!uid && !!employmentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agreements')
        .select('*')
        .eq('employment_id', employmentId!)
        .order('version', { ascending: false });
      if (error) throw error;
      return data.map(fromRow);
    },
  });
}

/** Changes waiting for my answer as a helper, across all my houses. */
export function usePendingChangesForHelper() {
  const uid = useUserId();
  return useQuery({
    queryKey: ['agreements', uid, 'pending-for-helper'],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agreements')
        .select('*, employments!inner(helper_id)')
        .eq('status', 'proposed')
        .gt('version', 1)
        .eq('employments.helper_id', uid!);
      if (error) throw error;
      return data.map((r) => fromRow(r as Row));
    },
  });
}

function useInvalidateAgreements() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['agreements'] });
    queryClient.invalidateQueries({ queryKey: ['employments'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };
}

export interface ProposeInput {
  employmentId: string;
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  paymentDueDay: number;
  effectiveFrom: ISODate;
}

export function useProposeAgreement() {
  const invalidate = useInvalidateAgreements();
  return useMutation({
    mutationFn: async (input: ProposeInput) => {
      const { data, error } = await supabase.rpc('propose_agreement', {
        p_employment_id: input.employmentId,
        p_monthly_salary_paise: input.monthlySalaryPaise,
        p_weekly_off_days: input.weeklyOffDays,
        p_payment_due_day: input.paymentDueDay,
        p_effective_from: input.effectiveFrom,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useRespondAgreement() {
  const invalidate = useInvalidateAgreements();
  return useMutation({
    mutationFn: async ({ agreementId, accept }: { agreementId: string; accept: boolean }) => {
      const { error } = await supabase.rpc('respond_agreement', {
        p_agreement_id: agreementId,
        p_accept: accept,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useWithdrawAgreement() {
  const invalidate = useInvalidateAgreements();
  return useMutation({
    mutationFn: async (agreementId: string) => {
      const { error } = await supabase.rpc('withdraw_agreement', { p_agreement_id: agreementId });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
