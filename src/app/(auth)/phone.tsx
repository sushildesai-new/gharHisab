import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Input, Screen, Text } from '@/components/ui';
import { sendOtp } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { normalizeIndianMobile } from '@/lib/phone';

export default function PhoneScreen() {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const phone = normalizeIndianMobile(value);
    if (!phone) {
      setError(t('auth.phoneInvalid'));
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await sendOtp(phone);
      router.push({ pathname: '/otp', params: { phone } });
    } catch (e) {
      setError(errorMessage(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label={t('auth.sendCode')} loading={busy} onPress={submit} />}>
      <AppHeader title={t('auth.phoneTitle')} onBack={() => router.back()} backLabel={t('common.back')} />
      <Text variant="body" muted>
        {t('auth.phoneBody')}
      </Text>
      <Input
        label={t('auth.phoneLabel')}
        prefix="+91"
        value={value}
        onChangeText={(v) => {
          setValue(v);
          if (error) setError(undefined);
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={14}
        placeholder="98765 43210"
        error={error}
        autoFocus
        onSubmitEditing={submit}
        returnKeyType="next"
      />
    </Screen>
  );
}
