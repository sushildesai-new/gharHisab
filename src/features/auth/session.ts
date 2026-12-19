import type { Session } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { supabase } from '@/lib/supabase';

interface SessionState {
  session: Session | null;
  initialized: boolean;
}

export const useSessionStore = create<SessionState>(() => ({ session: null, initialized: false }));

let started = false;

/** Load the saved session and keep the store in sync. Call once at app start. */
export function startSessionListener() {
  if (started) return;
  started = true;

  supabase.auth.getSession().then(({ data }) => {
    useSessionStore.setState({ session: data.session, initialized: true });
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    useSessionStore.setState({ session, initialized: true });
  });

  // Refresh tokens only while the app is in the foreground (Supabase guidance for React Native).
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export const useSession = () => useSessionStore((s) => s.session);
export const useUserId = () => useSessionStore((s) => s.session?.user.id ?? null);
