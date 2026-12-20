import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import type { WorkType } from '@/features/employment/api';
import { supabase } from '@/lib/supabase';

/**
 * Invite codes: the owner gets a 6-character code when adding a helper and passes it on
 * themselves (by voice or their own WhatsApp). The helper types it to see and answer the
 * invitation. Wrong codes are counted on the server; too many in an hour are refused.
 */
export const INVITE_CODE_LENGTH = 6;

/** "ab3 k-7q" → "AB3K7Q" (what the server compares). */
export function cleanInviteCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

/** "AB3K7Q" → "AB3 K7Q", easier to read aloud. */
export function formatInviteCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

export interface FoundInvitation {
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

/** Looks up a code. Resolves to null when there is no such open invitation. */
export async function findInvitation(code: string): Promise<FoundInvitation | null> {
  const { data, error } = await supabase.rpc('find_invitation', { p_code: cleanInviteCode(code) });
  if (error) throw error;
  const r = data?.[0];
  if (!r) return null;
  return {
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
  };
}

export function useRespondInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ code, accept }: { code: string; accept: boolean }) => {
      const { data, error } = await supabase.rpc('respond_invitation', {
        p_code: cleanInviteCode(code),
        p_accept: accept,
      });
      if (error) throw error;
      // The server answers null for a code that is wrong, used or expired.
      if (!data) throw new Error('invitation_not_found');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employments'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

/** The owner's current code for a helper who has not joined yet. */
export function useInviteCode(employmentId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['inviteCode', employmentId],
    enabled: !!employmentId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('invitation_code', { p_employment_id: employmentId! });
      if (error) throw error;
      return data ?? null;
    },
  });
}

/** Replaces the code (the old one stops working), e.g. if it was sent to the wrong person. */
export function useRenewInviteCode(employmentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('renew_invitation_code', { p_employment_id: employmentId });
      if (error) throw error;
      return data;
    },
    onSuccess: (code) => queryClient.setQueryData(['inviteCode', employmentId], code),
  });
}
