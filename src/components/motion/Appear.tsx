import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

/**
 * Fades and lifts its content in when it first appears. Pass `index` to stagger siblings.
 * Reanimated skips the animation when the system Reduce Motion setting is on.
 */
export function Appear({
  children,
  index = 0,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      style={style}
      entering={FadeInDown.delay(Math.min(index, 8) * motion.stagger)
        .duration(motion.slow)
        .springify()
        .damping(motion.spring.damping)}
    >
      {children}
    </Animated.View>
  );
}
