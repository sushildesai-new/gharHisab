import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { Card, Text } from '@/components/ui';
import { palette, space } from '@/theme/tokens';

/** A sprout in a clay pot that sways gently. Placeholder for the growing plant (P5b). */
function Sprout() {
  const reduceMotion = useReducedMotion();
  const sway = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    sway.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduceMotion, sway]);
  const leaves = useAnimatedStyle(() => ({ transform: [{ rotate: `${-5 + 10 * sway.value}deg` }] }));
  return (
    <View style={styles.sprout}>
      <Animated.View style={[styles.leaves, { transformOrigin: 'bottom' }, leaves]}>
        <Svg width={44} height={34} viewBox="0 0 44 34">
          <Path d="M22 34 V12" stroke={palette.leaf} strokeWidth={3} strokeLinecap="round" />
          <Ellipse cx={13} cy={12} rx={10} ry={5.5} fill={palette.leaf} transform="rotate(-25 13 12)" />
          <Ellipse cx={31} cy={9} rx={10} ry={5.5} fill="#3E9A62" transform="rotate(25 31 9)" />
        </Svg>
      </Animated.View>
      <Svg width={48} height={26} viewBox="0 0 48 26">
        <Path d="M4 0 H44 L38 26 H10 Z" fill={palette.terracotta} />
        <Path d="M2 0 H46 V6 H2 Z" fill="#A9442F" />
      </Svg>
    </View>
  );
}

/** Home: where each user's plant will grow (P5b). */
export function GardenTeaser() {
  const { t } = useTranslation();
  return (
    <Card variant="soft" style={styles.card}>
      <Sprout />
      <View style={styles.text}>
        <Text variant="subtitle">{t('garden.teaserTitle')}</Text>
        <Text variant="caption" muted>
          {t('garden.teaserBody')}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  sprout: { alignItems: 'center', width: 56 },
  leaves: { marginBottom: -2 },
  text: { flex: 1, gap: 2 },
});
