import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

import { useSessionStore, useUserId } from './session';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type AppView = Database['public']['Enums']['app_view'];

export async function sendOtp(phone: string) {
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) throw error;
}

export async function verifyOtp(phone: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' });
  if (error) throw error;
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.clear();
      useSessionStore.setState({ session: null });
    },
  });
}

export function useProfile() {
  const uid = useUserId();
  return useQuery({
    queryKey: ['profile', uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', uid!).single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const uid = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      patch: Partial<Pick<Profile, 'full_name' | 'preferred_language' | 'default_view'>>,
    ) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', uid!)
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (profile) => queryClient.setQueryData(['profile', uid], profile),
  });
}

export type AuthStatus = 'loading' | 'signedOut' | 'needsName' | 'needsRole' | 'ready' | 'error';

/** Where the user is in sign-in/onboarding. Drives the redirects in the route layouts. */
export function useAuthStatus(): { status: AuthStatus; profile: Profile | undefined; retry: () => void } {
  const initialized = useSessionStore((s) => s.initialized);
  const session = useSessionStore((s) => s.session);
  const profile = useProfile();
  const queryClient = useQueryClient();

  // The saved session belongs to an account that no longer exists (e.g. the local database was
  // reset): there is no profile row for it. Sign out instead of showing an error forever.
  const accountGone =
    !!session && profile.isError && (profile.error as { code?: string } | null)?.code === 'PGRST116';
  useEffect(() => {
    if (!accountGone) return;
    supabase.auth.signOut({ scope: 'local' }).finally(() => {
      queryClient.clear();
      useSessionStore.setState({ session: null });
    });
  }, [accountGone, queryClient]);

  let status: AuthStatus;
  if (!initialized) status = 'loading';
  else if (!session) status = 'signedOut';
  else if (profile.isPending || accountGone) status = 'loading';
  else if (profile.isError || !profile.data) status = 'error';
  else if (!profile.data.full_name) status = 'needsName';
  else if (!profile.data.default_view) status = 'needsRole';
  else status = 'ready';

  return { status, profile: profile.data, retry: () => profile.refetch() };
}
