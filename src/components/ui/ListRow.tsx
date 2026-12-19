import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, sizes, space } from '@/theme/tokens';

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
      {onPress ? <ChevronRight size={20} color={colors.textMuted} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.minTouch + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: 'NotoSans_500Medium' },
});
