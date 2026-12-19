import { router } from 'expo-router';
import { HandCoins } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

/** Welcome screen: the first thing a signed-out user sees. */
export default function Welcome() {
  const { t } = useTranslation();
  return (
    <Screen
      scroll={false}
      footer={
        <>
          <Button label={t('welcome.getStarted')} onPress={() => router.push('/phone')} />
          {__DEV__ ? (
            <Button
              label={t('dev.componentsTitle')}
              variant="tertiary"
              onPress={() => router.push('/dev/components')}
            />
          ) : null}
        </>
      }
    >
      <View style={styles.center}>
        <View style={styles.logo}>
          <HandCoins size={36} strokeWidth={1.75} color={colors.primary} />
        </View>
        <Text variant="heading" align="center">
          {t('common.appName')}
        </Text>
        <Text variant="body" muted align="center" style={styles.tagline}>
          {t('welcome.tagline')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  tagline: { maxWidth: 300 },
});
