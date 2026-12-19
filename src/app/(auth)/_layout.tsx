import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/features/auth/session';
import { colors } from '@/theme/tokens';

/** Sign-in screens. Signed-in users go back to the entry point. */
export default function AuthLayout() {
  const session = useSession();
  if (session) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
