import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import type { TFunction } from 'i18next';

import { useUserId } from '@/features/auth/session';
import { formatINR } from '@/lib/currency';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type AppNotification = Database['public']['Tables']['notifications']['Row'];

export function useNotifications() {
  const uid = useUserId();
  return useQuery({
    queryKey: ['notifications', uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  const uid = useUserId();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('recipient_id', uid!)
        .is('read_at', null);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

const KNOWN = [
  'invitation_received',
  'invitation_accepted',
  'invitation_declined',
  'invitation_cancelled',
  'agreement_proposed',
  'agreement_accepted',
  'agreement_declined',
  'agreement_withdrawn',
  'absence_recorded',
  'absence_removed',
  'owner_day_off',
  'concern_raised',
  'leave_requested',
  'leave_approved',
  'leave_rejected',
  'leave_cancelled',
  'payment_reversed',
  'bonus_added',
  'month_settled',
  'employment_ended',
] as const;
type KnownType = (typeof KNOWN)[number];

const day = (d: unknown) => (typeof d === 'string' ? format(parseISO(d), 'd MMM') : '');

/** The sentence shown for a notification, in the reader's language. */
export function notificationText(t: TFunction, n: AppNotification): string {
  const p = (n.params ?? {}) as Record<string, unknown>;
  const vars = {
    amount: typeof p.amount === 'number' ? formatINR(p.amount, { hidePaiseIfWhole: true }) : '',
    month: typeof p.month === 'string' ? format(parseISO(p.month), 'MMMM') : '',
    name: typeof p.helper_name === 'string' ? p.helper_name : '',
    date: day(p.date),
    range: p.start && p.end ? (p.start === p.end ? day(p.start) : `${day(p.start)} – ${day(p.end)}`) : '',
  };
  if (n.type === 'payment_recorded') {
    return t(p.kind === 'advance' ? 'notifications.payment_advance' : 'notifications.payment_recorded', vars);
  }
  if (n.type === 'concern_resolved') {
    return t(
      p.kept_absent ? 'notifications.concern_resolved_absent' : 'notifications.concern_resolved_present',
      vars,
    );
  }
  if ((KNOWN as readonly string[]).includes(n.type)) return t(`notifications.${n.type as KnownType}`, vars);
  return t('notifications.generic');
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id)
        .is('read_at', null);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
