import { StyleSheet, View, type ViewProps } from 'react-native';

import { DotField } from '@/components/art';
import { colors, radius, shadow, space } from '@/theme/tokens';

import { heroSurface, TextSurfaceContext } from './Text';

type Variant = 'plain' | 'hero' | 'soft' | 'highlight';

/**
 * Cards:
 *  - plain: paper card with a hairline border and soft warm shadow.
 *  - hero: deep indigo with a faint dot pattern; text inside turns light automatically.
 *  - soft: tinted, borderless (secondary info).
 *  - highlight: marigold-tinted, for things that need attention.
 */
export function Card({ style, variant = 'plain', children, ...rest }: ViewProps & { variant?: Variant }) {
  if (variant === 'hero') {
    return (
      <View style={[styles.card, styles.hero, style]} {...rest}>
        <DotField />
        <TextSurfaceContext.Provider value={heroSurface}>{children}</TextSurfaceContext.Provider>
      </View>
    );
  }
  return (
    <View style={[styles.card, variant === 'plain' ? styles.plain : variant === 'soft' ? styles.soft : styles.highlight, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space.lg + 2, gap: space.md },
  plain: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  soft: { backgroundColor: colors.bgDeep },
  highlight: { backgroundColor: colors.highlightSoft, borderWidth: 1, borderColor: '#F4D9A8' },
  hero: { backgroundColor: colors.primary, overflow: 'hidden', ...shadow.lifted, padding: space.xl },
});
