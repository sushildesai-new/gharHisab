import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, sizes, space } from '@/theme/tokens';

import { Text } from './Text';

/** Screen title with an optional back button and a small context line (e.g. "Lakshmi · Cooking"). */
export function AppHeader({
  title,
  context,
  onBack,
  backLabel = 'Back',
}: {
  title: string;
  context?: string;
  onBack?: () => void;
  backLabel?: string;
}) {
  return (
    <View style={styles.wrap}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={8}
          style={styles.back}
        >
          <ArrowLeft size={24} strokeWidth={sizes.iconStroke} color={colors.text} />
        </Pressable>
      ) : null}
      {context ? (
        <Text variant="label" muted>
          {context}
        </Text>
      ) : null}
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  back: {
    width: sizes.minTouch,
    height: sizes.minTouch,
    marginLeft: -space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
