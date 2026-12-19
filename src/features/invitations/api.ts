import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/session';
import type { WorkType } from '@/features/employment/api';
import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import { supabase } from '@/lib/supabase';

export interface PendingInvitation {
  invitationId: string;
  employmentId: string;
  ownerName: string;
  householdName: string;
  workType: WorkType;
  workTypeOther: string | null;
  startDate: ISODate;
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  paymentDueDay: number;
  expiresAt: string;
}

export function usePendingInvitations() {
  const uid = useUserId();
  return useQuery({
    queryKey: ['invitations', uid],
    enabled: !!uid,
    queryFn: async (): Promise<PendingInvitation[]> => {
      const { data, error } = await supabase.rpc('my_pending_invitations');
      if (error) throw error;
      return (data ?? []).map((r) => ({
        invitationId: r.invitation_id,
        employmentId: r.employment_id,
        ownerName: r.owner_name,
        householdName: r.household_name,
        workType: r.work_type,
        workTypeOther: r.work_type_other ?? null,
        startDate: r.start_date,
        monthlySalaryPaise: r.monthly_salary_paise,
        weeklyOffDays: r.weekly_off_days as Weekday[],
        paymentDueDay: r.payment_due_day,
        expiresAt: r.expires_at,
      }));
    },
  });
}

export function useRespondInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ invitationId, accept }: { invitationId: string; accept: boolean }) => {
      const { error } = await supabase.rpc('respond_invitation', {
        p_invitation_id: invitationId,
        p_accept: accept,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      queryClient.invalidateQueries({ queryKey: ['employments'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
