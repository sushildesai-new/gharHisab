import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type PressableProps } from 'react-native';

import { PressableScale } from '@/components/motion';
import { colors, radius, shadow, sizes, space } from '@/theme/tokens';

import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'celebrate';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
}

const palette: Record<Variant, { bg: string; bgPressed: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, bgPressed: colors.primaryPressed, fg: colors.onPrimary },
  secondary: { bg: colors.primarySoft, bgPressed: '#DCD9F0', fg: colors.primary },
  tertiary: { bg: 'transparent', bgPressed: colors.primarySoft, fg: colors.primary },
  danger: { bg: colors.surface, bgPressed: colors.dangerSoft, fg: colors.danger, border: colors.danger },
  /** Marigold, for happy moments (pay, accept, settle). Dark text on gold. */
  celebrate: { bg: colors.highlight, bgPressed: '#E59A2C', fg: colors.onMarigold },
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
  const filled = variant === 'primary' || variant === 'celebrate';
  const fg = isDisabled && !filled ? colors.disabled : isDisabled ? colors.surface : p.fg;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      haptic={variant !== 'tertiary'}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        filled && !isDisabled && shadow.card,
        {
          backgroundColor: isDisabled && filled ? colors.disabled : pressed ? p.bgPressed : p.bg,
          borderColor: isDisabled && p.border ? colors.disabled : (p.border ?? 'transparent'),
        },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={filled ? colors.surface : p.fg} />
      ) : (
        <View style={styles.content}>
          {Icon ? <Icon size={sizes.icon} strokeWidth={2} color={fg} /> : null}
          <Text variant="label" color={fg} style={styles.label}>
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.buttonHeight,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontSize: 16, fontFamily: 'NotoSans_600SemiBold' },
});
