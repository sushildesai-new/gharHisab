import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Input, Screen, Text } from '@/components/ui';
import { useUpdateProfile } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';

export default function NameScreen() {
  const { t } = useTranslation();
  const update = useUpdateProfile();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('onboarding.nameInvalid'));
      return;
    }
    update.mutate(
      { full_name: trimmed },
      {
        onSuccess: () => router.replace('/'),
        onError: (e) => setError(errorMessage(t, e)),
      },
    );
  };

  return (
    <Screen footer={<Button label={t('common.continue')} loading={update.isPending} onPress={submit} />}>
      <AppHeader title={t('onboarding.nameTitle')} />
      <Text variant="body" muted>
        {t('onboarding.nameBody')}
      </Text>
      <Input
        label={t('onboarding.nameLabel')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (error) setError(undefined);
        }}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        maxLength={80}
        error={error}
        autoFocus
        onSubmitEditing={submit}
      />
    </Screen>
  );
}
