import { ArrowLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Squiggle } from '@/components/art';
import { PressableScale } from '@/components/motion';
import { colors, radius, sizes, space } from '@/theme/tokens';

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
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={8}
          haptic={false}
          scaleTo={0.9}
          style={styles.back}
        >
          <ArrowLeft size={22} strokeWidth={2} color={colors.text} />
        </PressableScale>
      ) : null}
      {context ? (
        <Text variant="label" muted style={styles.context}>
          {context}
        </Text>
      ) : null}
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      <Squiggle />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
    minWidth: sizes.minTouch - 4,
  },
  context: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 12 },
});
