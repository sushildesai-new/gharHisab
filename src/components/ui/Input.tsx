import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, sizes, space, type as typeScale } from '@/theme/tokens';

import { Text } from './Text';

export interface InputProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
  /** Fixed text shown before the input, e.g. "+91" or "₹". */
  prefix?: string;
}

export function Input({ label, hint, error, prefix, style, onFocus, onBlur, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;
  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <View style={[styles.field, { borderColor }]}>
        {prefix ? (
          <Text variant="body" muted style={styles.prefix}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      </View>
      {error ? (
        <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" muted>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  field: {
    minHeight: sizes.inputHeight,
    borderWidth: 1.5,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
  },
  prefix: { marginRight: space.sm },
  input: { ...typeScale.body, flex: 1, color: colors.text, paddingVertical: space.md },
});
