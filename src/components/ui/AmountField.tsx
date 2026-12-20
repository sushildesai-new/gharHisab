import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors, fonts, palette, radius, space } from '@/theme/tokens';

import { Text } from './Text';

/** A big rupee amount the eye goes to first: ₹ and the figure in Baloo, on a warm card. */
export function AmountField({
  label,
  value,
  onChangeText,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  hint?: string;
  error?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.card,
        focused && styles.focused,
        error ? styles.error : null,
      ]}
    >
      <Text variant="label" muted align="center">
        {label}
      </Text>
      <View style={styles.row}>
        <Text style={styles.rupee}>₹</Text>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.disabled}
          selectionColor={colors.primary}
          maxFontSizeMultiplier={1.3}
          style={styles.input}
        />
      </View>
      {error ? (
        <Text variant="caption" color={colors.danger} align="center" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" muted align="center">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgDeep,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: space.lg,
    paddingHorizontal: space.xl,
    gap: space.xs,
  },
  focused: { borderColor: palette.marigold, backgroundColor: colors.surface },
  error: { borderColor: colors.danger },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  rupee: { fontFamily: fonts.display, fontSize: 34, lineHeight: 52, color: colors.textMuted, marginRight: 4 },
  input: {
    fontFamily: fonts.displayBold,
    fontSize: 46,
    lineHeight: 56,
    color: colors.text,
    minWidth: 80,
    textAlign: 'center',
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
  },
});
