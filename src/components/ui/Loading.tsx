import { StyleSheet, View } from 'react-native';

import { EmptyActivityArt } from '@/components/art';
import { ScreenSkeleton } from '@/components/motion';
import { colors, space } from '@/theme/tokens';

import { Button } from './Button';
import { Text } from './Text';

/** While a screen loads: a breathing skeleton in the shape of a screen, not a spinner. */
export function Loading() {
  return <ScreenSkeleton />;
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
      <EmptyActivityArt size={110} />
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
