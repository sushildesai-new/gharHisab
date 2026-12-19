import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { colors, type TypeVariant, type as typeScale } from '@/theme/tokens';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: string;
  muted?: boolean;
  align?: 'left' | 'center' | 'right';
}

export function Text({ variant = 'body', color, muted, align, style, ...rest }: TextProps) {
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      style={[
        typeScale[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text), textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}
