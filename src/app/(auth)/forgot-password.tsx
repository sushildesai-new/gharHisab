import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Card, Input, Screen, Text } from '@/components/ui';
import { requestPasswordReset, resetPassword } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { MIN_PASSWORD_LENGTH, normalizeUsername, validateUsername } from '@/lib/username';

/** Step 1: username → a code is emailed (if a recovery email exists). Step 2: code + new password. */
export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const [step, setStep] = useState<'username' | 'code'>('username');
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; code?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    if (busy) return;
    const problem = validateUsername(username);
    if (problem) {
      setErrors({ username: problem === 'length' ? t('auth.usernameLength') : t('auth.usernameCharacters') });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await requestPasswordReset(username);
      setStep('code');
    } catch (e) {
      setErrors({ username: errorMessage(t, e) });
    } finally {
      setBusy(false);
    }
  };

  const setNewPassword = async () => {
    if (busy) return;
    const next = {
      code: /^\d{6}$/.test(code) ? undefined : t('auth.codeInvalid'),
      password: password.length < MIN_PASSWORD_LENGTH ? t('auth.passwordShort') : undefined,
    };
    setErrors(next);
    if (next.code || next.password) return;
    setBusy(true);
    try {
      await resetPassword(username, code, password);
      // Signed in with the new password: the auth layout redirects.
    } catch (e) {
      const code = (e as { code?: string }).code;
      setErrors(code === 'weak_password' ? { password: errorMessage(t, e) } : { code: t('errors.wrong_code') });
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        step === 'username' ? (
          <Button label={t('auth.sendCode')} loading={busy} onPress={sendCode} />
        ) : (
          <>
            <Button label={t('auth.setPassword')} loading={busy} onPress={setNewPassword} />
            <Button label={t('auth.sendCode')} variant="tertiary" disabled={busy} onPress={sendCode} />
          </>
        )
      }
    >
      <AppHeader title={t('auth.forgotTitle')} onBack={() => router.back()} backLabel={t('common.back')} />
      {step === 'username' ? (
        <>
          <Text variant="body" muted>
            {t('auth.forgotBody')}
          </Text>
          <Input
            label={t('auth.username')}
            value={username}
            onChangeText={(v) => {
              setUsername(v);
              if (errors.username) setErrors({});
            }}
            error={errors.username}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            maxLength={20}
            autoFocus
            onSubmitEditing={sendCode}
          />
          <Card>
            <Text variant="caption" muted>
              {t('auth.noEmailHint')}
            </Text>
          </Card>
        </>
      ) : (
        <>
          <Text variant="body" muted>
            {t('auth.codeSentBody', { username: normalizeUsername(username) })}
          </Text>
          <Input
            label={t('auth.codeLabel')}
            value={code}
            onChangeText={(v) => {
              setCode(v.replace(/\D/g, '').slice(0, 6));
              if (errors.code) setErrors((x) => ({ ...x, code: undefined }));
            }}
            error={errors.code}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
            autoFocus
            style={{ letterSpacing: 8, fontSize: 22 }}
          />
          <Input
            label={t('auth.newPassword')}
            hint={t('auth.passwordHint')}
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
            }}
            error={errors.password}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={setNewPassword}
          />
        </>
      )}
    </Screen>
  );
}
