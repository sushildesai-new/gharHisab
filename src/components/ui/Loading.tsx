import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme/tokens';

import { Button } from './Button';
import { Text } from './Text';

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export function LoadError({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text variant="body" muted align="center">
        {message}
      </Text>
      <Button label={retryLabel} variant="secondary" fullWidth={false} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.lg,
    padding: space.xl,
    backgroundColor: colors.bg,
  },
});
