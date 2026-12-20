import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, motion, radius, sizes, space, type as typeScale } from '@/theme/tokens';

import { Text } from './Text';

export interface InputProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
  /** Fixed text shown before the input, e.g. "+91" or "₹". */
  prefix?: string;
}

/** A warm filled field; on focus the border turns indigo and a soft ring fades in. */
export function Input({ label, hint, error, prefix, style, onFocus, onBlur, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = withTiming(focused ? 1 : 0, { duration: motion.fast });
  }, [focused, f]);
  const field = useAnimatedStyle(() => ({
    borderColor: error ? colors.danger : interpolateColor(f.value, [0, 1], [colors.border, colors.primary]),
    backgroundColor: interpolateColor(f.value, [0, 1], [colors.bgDeep, colors.surface]),
  }));
  const ring = useAnimatedStyle(() => ({ opacity: error ? 0 : f.value }));

  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <View>
        <Animated.View pointerEvents="none" style={[styles.ring, ring]} />
        <Animated.View style={[styles.field, field]}>
          {prefix ? (
            <Text variant="body" muted style={styles.prefix}>
              {prefix}
            </Text>
          ) : null}
          <TextInput
            accessibilityLabel={label}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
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
        </Animated.View>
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
  ring: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: radius.md + 4,
    backgroundColor: colors.primarySoft,
  },
  field: {
    minHeight: sizes.inputHeight,
    borderWidth: 1.5,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
  },
  prefix: { marginRight: space.sm },
  input: { ...typeScale.body, flex: 1, color: colors.text, paddingVertical: space.md },
});
