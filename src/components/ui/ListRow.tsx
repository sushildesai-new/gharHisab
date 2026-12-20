import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/motion';
import { colors, fonts, radius, sizes, space } from '@/theme/tokens';

import { Text } from './Text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Shown on the right, e.g. an amount or a StatusPill. */
  trailing?: ReactNode;
  leading?: ReactNode;
  onPress?: () => void;
}

export function ListRow({ title, subtitle, trailing, leading, onPress }: ListRowProps) {
  const body = (
    <>
      {leading}
      <View style={styles.text}>
        <Text variant="body" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" muted numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? (
        <View style={styles.chevron}>
          <ChevronRight size={18} strokeWidth={2} color={colors.primary} />
        </View>
      ) : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      haptic={false}
      scaleTo={0.98}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {body}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.minTouch + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.bgDeep },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.medium },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
