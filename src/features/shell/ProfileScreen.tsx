import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { AppHeader, Button, Card, Input, ListRow, Screen, Sheet, Text } from '@/components/ui';
import {
  useProfile,
  useRecoveryEmail,
  useSetRecoveryEmail,
  useSignOut,
  useUpdateProfile,
} from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { formatPhone, normalizeIndianMobile } from '@/lib/phone';
import { space } from '@/theme/tokens';

type Editing = 'phone' | 'email' | null;

export function ProfileScreen({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const recoveryEmail = useRecoveryEmail().data;
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const [editing, setEditing] = useState<Editing>(null);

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
        {profile?.username ? <ListRow title={t('profileScreen.username')} subtitle={profile.username} /> : null}
        <ListRow
          title={t('profileScreen.phone')}
          subtitle={profile?.phone ? formatPhone(profile.phone) : t('profileScreen.phoneNone')}
          onPress={() => setEditing('phone')}
        />
        {profile?.username ? (
          <ListRow
            title={t('profileScreen.recoveryEmail')}
            subtitle={recoveryEmail ?? t('profileScreen.recoveryNone')}
            onPress={() => setEditing('email')}
          />
        ) : null}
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
      {/* Remounted per open so each edit starts from the saved value. */}
      {editing === 'phone' ? (
        <EditPhoneSheet key="phone" current={profile?.phone ?? null} onClose={() => setEditing(null)} />
      ) : null}
      {editing === 'email' ? (
        <EditEmailSheet key="email" current={recoveryEmail ?? null} onClose={() => setEditing(null)} />
      ) : null}
    </Screen>
  );
}

function EditPhoneSheet({ current, onClose }: { current: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const update = useUpdateProfile();
  const [value, setValue] = useState(current ? current.replace(/^\+91/, '') : '');
  const [error, setError] = useState<string>();

  const save = (phone: string | null) =>
    update.mutate({ phone }, { onSuccess: onClose, onError: (e) => setError(errorMessage(t, e)) });

  const submit = () => {
    if (!value.trim()) return save(null);
    const mobile = normalizeIndianMobile(value);
    if (!mobile) return setError(t('errors.invalid_phone'));
    save(mobile);
  };

  return (
    <Sheet visible onClose={onClose} closeLabel={t('common.cancel')}>
      <Text variant="subtitle">{t('profileScreen.phone')}</Text>
      <Input
        label={t('profileScreen.phone')}
        hint={t('profileScreen.phoneHint')}
        prefix="+91"
        value={value}
        onChangeText={(v) => {
          setValue(v);
          if (error) setError(undefined);
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={14}
        placeholder="98765 43210"
        error={error}
        autoFocus
      />
      <Button label={t('common.save')} loading={update.isPending} onPress={submit} />
      {current ? (
        <Button label={t('profileScreen.remove')} variant="tertiary" disabled={update.isPending} onPress={() => save(null)} />
      ) : null}
    </Sheet>
  );
}

function EditEmailSheet({ current, onClose }: { current: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const setEmail = useSetRecoveryEmail();
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string>();

  const save = (email: string) =>
    setEmail.mutate(email, { onSuccess: onClose, onError: (e) => setError(errorMessage(t, e)) });

  return (
    <Sheet visible onClose={onClose} closeLabel={t('common.cancel')}>
      <Text variant="subtitle">{t('profileScreen.recoveryEmail')}</Text>
      <Input
        label={t('profileScreen.recoveryLabel')}
        hint={t('profileScreen.recoveryHint')}
        value={value}
        onChangeText={(v) => {
          setValue(v);
          if (error) setError(undefined);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        maxLength={254}
        error={error}
        autoFocus
      />
      <Button label={t('common.save')} loading={setEmail.isPending} onPress={() => save(value)} />
      {current ? (
        <Button
          label={t('profileScreen.remove')}
          variant="tertiary"
          disabled={setEmail.isPending}
          onPress={() => save('')}
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { gap: 0, paddingVertical: space.xs },
  actions: { gap: space.sm },
});
