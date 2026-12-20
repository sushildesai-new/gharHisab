import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius } from '@/theme/tokens';

/** A soft placeholder block that breathes while content loads. */
export function Skeleton({
  width = '100%',
  height = 16,
  round = radius.sm,
}: {
  width?: DimensionValue;
  height?: number;
  round?: number;
}) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0.55);
  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduceMotion, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return <Animated.View style={[styles.block, { width, height, borderRadius: round }, style]} />;
}

/** A screen-shaped skeleton: header, a hero card and a few rows. */
export function ScreenSkeleton() {
  return (
    <View style={styles.screen} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <Skeleton width="40%" height={14} />
      <Skeleton width="70%" height={34} />
      <Skeleton height={150} round={radius.lg} />
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.row}>
          <Skeleton width={44} height={44} round={radius.pill} />
          <View style={styles.rowText}>
            <Skeleton width="60%" height={14} />
            <Skeleton width="35%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.bgDeep },
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, paddingTop: 72, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1, gap: 8 },
});
