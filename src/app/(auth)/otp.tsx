import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Input, Screen, Text } from '@/components/ui';
import { sendOtp, verifyOtp } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';

const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const { t } = useTranslation();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const submit = async (value = code) => {
    if (busy) return;
    if (!/^\d{6}$/.test(value)) {
      setError(t('auth.otpInvalid'));
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await verifyOtp(phone, value);
      // The session listener updates the store; the entry point decides where to go next.
      router.replace('/');
    } catch (e) {
      setError(errorMessage(t, e));
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(undefined);
    try {
      await sendOtp(phone);
      setWait(RESEND_SECONDS);
    } catch (e) {
      setError(errorMessage(t, e));
    }
  };

  return (
    <Screen
      footer={
        <>
          <Button label={t('auth.verify')} loading={busy} onPress={() => submit()} />
          <Button
            label={wait > 0 ? t('auth.resendIn', { seconds: wait }) : t('auth.resend')}
            variant="tertiary"
            disabled={wait > 0 || busy}
            onPress={resend}
          />
        </>
      }
    >
      <AppHeader title={t('auth.otpTitle')} onBack={() => router.back()} backLabel={t('auth.changeNumber')} />
      <Text variant="body" muted>
        {t('auth.otpBody', { phone: formatPhone(phone ?? '') })}
      </Text>
      <Input
        label={t('auth.otpLabel')}
        value={code}
        onChangeText={(v) => {
          const digits = v.replace(/\D/g, '').slice(0, 6);
          setCode(digits);
          if (error) setError(undefined);
          if (digits.length === 6) submit(digits);
        }}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        placeholder="••••••"
        error={error}
        autoFocus
        style={{ letterSpacing: 8, fontSize: 22 }}
      />
    </Screen>
  );
}
