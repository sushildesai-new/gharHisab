import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/lib/supabase';
import { toAuthEmail } from '@/lib/username';
import type { Database } from '@/types/database';

import { useSessionStore, useUserId } from './session';
import { signOutOfGoogle } from './social';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type AppView = Database['public']['Enums']['app_view'];

/**
 * Username & password. Supabase signs in by email, so the username maps to an internal
 * address that never receives mail (see src/lib/username.ts).
 */
export async function signUpWithPassword(username: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email: toAuthEmail(username),
    password,
    options: { data: { username: username.trim().toLowerCase() } },
  });
  if (error) throw error;
  if (!data.session) throw new Error('sign_up_no_session');
}

export async function signInWithPassword(username: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: toAuthEmail(username), password });
  if (error) throw error;
}

/** Emails a reset code if this username saved a recovery email. Always looks successful. */
export async function requestPasswordReset(username: string) {
  const { error } = await supabase.functions.invoke('password-reset', {
    body: { username: username.trim().toLowerCase() },
  });
  if (error) throw error;
}

/** Checks the emailed code, then sets the new password (the user ends up signed in). */
export async function resetPassword(username: string, code: string, newPassword: string) {
  const { error } = await supabase.auth.verifyOtp({ email: toAuthEmail(username), token: code, type: 'recovery' });
  if (error) throw error;
  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) throw updateError;
}

export function useRecoveryEmail() {
  const uid = useUserId();
  return useQuery({
    queryKey: ['recoveryEmail', uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_recovery_email');
      if (error) throw error;
      return data ?? null;
    },
  });
}

export function useSetRecoveryEmail() {
  const uid = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      const { error } = await supabase.rpc('set_recovery_email', { p_email: email });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recoveryEmail', uid] }),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await signOutOfGoogle();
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
      patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_language' | 'default_view'>>,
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
