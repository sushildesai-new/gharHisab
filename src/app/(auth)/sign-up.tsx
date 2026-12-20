import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Input, Screen, Text } from '@/components/ui';
import { signUpWithPassword } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { MIN_PASSWORD_LENGTH, validateUsername } from '@/lib/username';

export default function SignUpScreen() {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ username?: string; password?: string; confirm?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const problem = validateUsername(username);
    const next = {
      username:
        problem === 'length' ? t('auth.usernameLength') : problem === 'characters' ? t('auth.usernameCharacters') : undefined,
      password: password.length < MIN_PASSWORD_LENGTH ? t('auth.passwordShort') : undefined,
      confirm: confirm !== password ? t('auth.passwordMismatch') : undefined,
    };
    setErrors(next);
    if (next.username || next.password || next.confirm) return;
    setBusy(true);
    try {
      await signUpWithPassword(username, password);
      // Signed in: the auth layout redirects to onboarding.
    } catch (e) {
      const message = errorMessage(t, e);
      const code = (e as { code?: string }).code;
      setErrors(code === 'weak_password' ? { password: message } : { username: message });
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        <>
          <Button label={t('auth.signUpAction')} loading={busy} onPress={submit} />
          <Button label={t('auth.haveAccount')} variant="tertiary" onPress={() => router.replace('/sign-in')} />
        </>
      }
    >
      <AppHeader title={t('auth.signUpTitle')} onBack={() => router.back()} backLabel={t('common.back')} />
      <Text variant="body" muted>
        {t('auth.signUpBody')}
      </Text>
      <Input
        label={t('auth.username')}
        hint={t('auth.usernameHint')}
        value={username}
        onChangeText={(v) => {
          setUsername(v);
          if (errors.username) setErrors((x) => ({ ...x, username: undefined }));
        }}
        error={errors.username}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={20}
        autoFocus
      />
      <Input
        label={t('auth.password')}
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
      />
      <Input
        label={t('auth.confirmPassword')}
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v);
          if (errors.confirm) setErrors((x) => ({ ...x, confirm: undefined }));
        }}
        error={errors.confirm}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
        returnKeyType="go"
      />
    </Screen>
  );
}
