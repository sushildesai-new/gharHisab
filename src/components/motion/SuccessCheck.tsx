import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  useAnimatedStyle,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, motion } from '@/theme/tokens';

import { successHaptic } from './haptics';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const R = 34;
const CIRCLE = 2 * Math.PI * R;
const CHECK = 48;

/** A circle and check mark that draw themselves, with a success haptic. For "saved / settled / joined". */
export function SuccessCheck({ size = 88, color = colors.success }: { size?: number; color?: string }) {
  const reduceMotion = useReducedMotion();
  const ring = useSharedValue(reduceMotion ? 1 : 0);
  const tick = useSharedValue(reduceMotion ? 1 : 0);
  const pop = useSharedValue(reduceMotion ? 1 : 0.6);

  useEffect(() => {
    successHaptic();
    if (reduceMotion) return;
    ring.value = withTiming(1, { duration: motion.slow, easing: Easing.out(Easing.cubic) });
    tick.value = withDelay(motion.slow - 80, withTiming(1, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
    pop.value = withSpring(1, motion.bouncy);
  }, [reduceMotion, ring, tick, pop]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: CIRCLE * (1 - ring.value) }));
  const tickProps = useAnimatedProps(() => ({ strokeDashoffset: CHECK * (1 - tick.value) }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, popStyle]} aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 80 80">
        <Circle cx={40} cy={40} r={R} fill={colors.successSoft} />
        <AnimatedCircle
          cx={40}
          cy={40}
          r={R}
          stroke={color}
          strokeWidth={4}
          fill="none"
          strokeDasharray={CIRCLE}
          animatedProps={ringProps}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
        />
        <AnimatedPath
          d="M26 41 L36 51 L55 31"
          stroke={color}
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={CHECK}
          animatedProps={tickProps}
        />
      </Svg>
    </Animated.View>
  );
}
