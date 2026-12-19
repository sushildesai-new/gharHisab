import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { AppHeader, Button, Card, ListRow, Screen } from '@/components/ui';
import { useProfile, useSignOut, useUpdateProfile } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { space } from '@/theme/tokens';

export function ProfileScreen({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const update = useUpdateProfile();
  const signOut = useSignOut();

  const switchView = () =>
    update.mutate(
      { default_view: role === 'owner' ? 'helper' : 'owner' },
      {
        onSuccess: () => router.replace('/'),
        onError: (e) => Alert.alert(errorMessage(t, e)),
      },
    );

  return (
    <Screen edges={['top']}>
      <AppHeader title={t('profileScreen.title')} />
      <Card style={styles.card}>
        <ListRow title={t('profileScreen.name')} subtitle={profile?.full_name ?? ''} />
        <ListRow title={t('profileScreen.phone')} subtitle={profile ? formatPhone(profile.phone) : ''} />
        <ListRow title={t('profileScreen.language')} subtitle="English" />
      </Card>
      <View style={styles.actions}>
        <Button
          label={role === 'owner' ? t('profileScreen.switchToHelper') : t('profileScreen.switchToOwner')}
          variant="secondary"
          loading={update.isPending}
          onPress={switchView}
        />
        <Button
          label={t('profileScreen.signOut')}
          variant="tertiary"
          loading={signOut.isPending}
          onPress={() => signOut.mutate(undefined, { onSuccess: () => router.replace('/') })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 0, paddingVertical: space.xs },
  actions: { gap: space.sm },
});
