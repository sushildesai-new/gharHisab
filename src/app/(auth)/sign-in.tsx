import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Input, Screen } from '@/components/ui';
import { signInWithPassword } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { validateUsername } from '@/lib/username';

export default function SignInScreen() {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (validateUsername(username) || !password) {
      setError(t('errors.wrong_login'));
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await signInWithPassword(username, password);
      // The session listener updates the store; the auth layout then redirects.
    } catch (e) {
      setError(errorMessage(t, e));
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        <>
          <Button label={t('auth.signInAction')} loading={busy} onPress={submit} />
          <Button label={t('auth.forgot')} variant="tertiary" onPress={() => router.push('/forgot-password')} />
          <Button label={t('auth.noAccount')} variant="tertiary" onPress={() => router.replace('/sign-up')} />
        </>
      }
    >
      <AppHeader title={t('auth.signInTitle')} onBack={() => router.back()} backLabel={t('common.back')} />
      <Input
        label={t('auth.username')}
        value={username}
        onChangeText={(v) => {
          setUsername(v);
          if (error) setError(undefined);
        }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        maxLength={20}
        autoFocus
        returnKeyType="next"
      />
      <Input
        label={t('auth.password')}
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (error) setError(undefined);
        }}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        error={error}
        onSubmitEditing={submit}
        returnKeyType="go"
      />
    </Screen>
  );
}
