import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Squiggle, WelcomeScene } from '@/components/art';
import { Appear } from '@/components/motion';
import { Button, Screen, Text } from '@/components/ui';
import {
  appleSignInAvailable,
  googleSignInAvailable,
  signInWithApple,
  signInWithGoogle,
  SignInCancelled,
} from '@/features/auth/social';
import { errorMessage } from '@/lib/errors';
import { colors, space } from '@/theme/tokens';

/** Welcome screen: the first thing a signed-out user sees. */
export default function Welcome() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const [error, setError] = useState<string>();
  const [showApple, setShowApple] = useState(false);

  useEffect(() => {
    appleSignInAvailable().then(setShowApple, () => setShowApple(false));
  }, []);

  const run = async (which: 'google' | 'apple') => {
    setError(undefined);
    setBusy(which);
    try {
      await (which === 'google' ? signInWithGoogle() : signInWithApple());
      // The session listener updates the store; the auth layout then redirects.
    } catch (e) {
      if (!(e instanceof SignInCancelled)) setError(errorMessage(t, e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      scroll={false}
      footer={
        <Appear index={3} style={styles.footer}>
          {error ? (
            <Text variant="caption" color={colors.danger} align="center">
              {error}
            </Text>
          ) : null}
          {showApple ? (
            <Button
              label={t('welcome.apple')}
              variant="secondary"
              loading={busy === 'apple'}
              disabled={busy !== null}
              onPress={() => run('apple')}
            />
          ) : null}
          {googleSignInAvailable ? (
            <Button
              label={t('welcome.google')}
              variant="secondary"
              loading={busy === 'google'}
              disabled={busy !== null}
              onPress={() => run('google')}
            />
          ) : null}
          <Button label={t('welcome.signIn')} disabled={busy !== null} onPress={() => router.push('/sign-in')} />
          <Button
            label={t('welcome.createAccount')}
            variant="tertiary"
            disabled={busy !== null}
            onPress={() => router.push('/sign-up')}
          />
          {__DEV__ ? (
            <Button
              label={t('dev.componentsTitle')}
              variant="tertiary"
              onPress={() => router.push('/dev/components')}
            />
          ) : null}
        </Appear>
      }
    >
      <View style={styles.center}>
        <Appear>
          <WelcomeScene width={250} />
        </Appear>
        <Appear index={1} style={styles.titleBlock}>
          <Text variant="display" align="center">
            {t('common.appName')}
          </Text>
          <Squiggle width={84} />
        </Appear>
        <Appear index={2}>
          <Text variant="body" muted align="center" style={styles.tagline}>
            {t('welcome.tagline')}
          </Text>
        </Appear>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  titleBlock: { alignItems: 'center', gap: 2, marginTop: space.md },
  tagline: { maxWidth: 300, color: colors.textMuted },
  footer: { gap: space.sm },
});
