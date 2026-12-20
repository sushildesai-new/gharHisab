import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { palette } from '@/theme/tokens';

const PETALS = 12;
const COLORS = [palette.marigold, palette.terracotta, palette.marigold, '#F7C873'];

function Petal({ index, distance }: { index: number; distance: number }) {
  const t = useSharedValue(0);
  const angle = (index / PETALS) * Math.PI * 2 + (index % 2 ? 0.2 : -0.1);
  const reach = distance * (index % 3 === 0 ? 1 : 0.78);
  useEffect(() => {
    t.value = withDelay(index * 12, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
  }, [index, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? 1 : 1 - (t.value - 0.7) / 0.3,
    transform: [
      { translateX: Math.cos(angle) * reach * t.value },
      { translateY: Math.sin(angle) * reach * t.value + 30 * t.value * t.value },
      { rotate: `${(angle * 180) / Math.PI + 360 * t.value}deg` },
      { scale: 0.4 + 0.6 * Math.min(1, t.value * 3) },
    ],
  }));
  return (
    <Animated.View style={[styles.petal, style]}>
      <Svg width={14} height={18} viewBox="0 0 14 18">
        <Path d="M7 0 C13 5 13 12 7 18 C1 12 1 5 7 0 Z" fill={COLORS[index % COLORS.length]} />
      </Svg>
    </Animated.View>
  );
}

/** A one-off burst of marigold petals, for "month settled". Nothing is drawn when Reduce Motion is on. */
export function PetalBurst({ distance = 120 }: { distance?: number }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={styles.wrap}>
      {Array.from({ length: PETALS }, (_, i) => (
        <Petal key={i} index={i} distance={distance} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  petal: { position: 'absolute' },
});
