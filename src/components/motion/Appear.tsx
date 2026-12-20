import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

/**
 * A short, plain fade when content first appears (no movement, no bounce).
 * `index` is accepted for older call sites and ignored. Skipped with Reduce Motion.
 */
export function Appear({
  children,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View style={style} entering={FadeIn.duration(motion.fast)}>
      {children}
    </Animated.View>
  );
}
