import { Redirect, Stack } from 'expo-router';

import { Loading } from '@/components/ui';
import { useAuthStatus } from '@/features/auth/api';
import { colors } from '@/theme/tokens';

/** Stack for the owner/helper areas. Anyone not fully signed in goes back to the entry point. */
export function RoleStack() {
  const { status } = useAuthStatus();
  if (status === 'loading') return <Loading />;
  if (status !== 'ready') return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
