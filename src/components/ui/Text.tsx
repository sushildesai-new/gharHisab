import { createContext, useContext } from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { colors, type TypeVariant, type as typeScale } from '@/theme/tokens';

/** Default text colours for a surface. Hero (indigo) cards switch text to light automatically. */
export const TextSurfaceContext = createContext<{ text: string; muted: string }>({
  text: colors.text,
  muted: colors.textMuted,
});
export const heroSurface = { text: colors.onHero, muted: colors.onHeroMuted };

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: string;
  muted?: boolean;
  align?: 'left' | 'center' | 'right';
}

export function Text({ variant = 'body', color, muted, align, style, ...rest }: TextProps) {
  const surface = useContext(TextSurfaceContext);
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      style={[
        typeScale[variant],
        { color: color ?? (muted ? surface.muted : surface.text), textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}
