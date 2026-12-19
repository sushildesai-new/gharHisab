import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { colors, radius, sizes, space } from '@/theme/tokens';

import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
}

const palette: Record<Variant, { bg: string; bgPressed: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, bgPressed: colors.primaryPressed, fg: colors.onPrimary },
  secondary: {
    bg: colors.surface,
    bgPressed: colors.primarySoft,
    fg: colors.primary,
    border: colors.primary,
  },
  tertiary: { bg: 'transparent', bgPressed: colors.primarySoft, fg: colors.primary },
  danger: { bg: colors.surface, bgPressed: colors.dangerSoft, fg: colors.danger, border: colors.danger },
};

export function Button({
  label,
  variant = 'primary',
  icon: Icon,
  loading,
  disabled,
  fullWidth = true,
  ...rest
}: ButtonProps) {
  const p = palette[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        {
          backgroundColor:
            isDisabled && variant === 'primary' ? colors.disabled : pressed ? p.bgPressed : p.bg,
          borderColor: isDisabled ? colors.disabled : (p.border ?? 'transparent'),
        },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onPrimary : p.fg} />
      ) : (
        <View style={styles.content}>
          {Icon ? (
            <Icon
              size={sizes.icon}
              strokeWidth={sizes.iconStroke}
              color={isDisabled && variant !== 'primary' ? colors.disabled : p.fg}
            />
          ) : null}
          <Text
            variant="label"
            color={isDisabled && variant !== 'primary' ? colors.disabled : p.fg}
            style={styles.label}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.buttonHeight,
    paddingHorizontal: space.xl,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontSize: 16 },
});
