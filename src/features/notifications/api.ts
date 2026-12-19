import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';

import { useUserId } from '@/features/auth/session';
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
] as const;
type KnownType = (typeof KNOWN)[number];

/** The sentence shown for a notification, in the reader's language. */
export function notificationText(t: TFunction, n: AppNotification): string {
  const params = (n.params ?? {}) as Record<string, string>;
  if ((KNOWN as readonly string[]).includes(n.type)) {
    return t(`notifications.${n.type as KnownType}`, { name: params.helper_name ?? '' });
  }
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
