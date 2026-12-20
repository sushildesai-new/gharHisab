import { useState } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

import { pressHaptic } from './haptics';

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  /** How far it shrinks while pressed. */
  scaleTo?: number;
  haptic?: boolean;
}

/** Style keys that place the element among its siblings; they go on the outer (scaling) view. */
const OUTER_KEYS = new Set([
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'width',
  'minWidth',
  'maxWidth',
  'height',
  'minHeight',
  'maxHeight',
  'aspectRatio',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'position',
  'top',
  'bottom',
  'left',
  'right',
  'zIndex',
]);

function split(style: StyleProp<ViewStyle>): { outer: ViewStyle; inner: ViewStyle } {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) (OUTER_KEYS.has(k) ? outer : inner)[k] = v;
  // The pressable fills the outer view, so sizes set on the outer still apply to the visible box.
  if (outer.minHeight !== undefined) inner.minHeight = outer.minHeight;
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/**
 * A Pressable that gently shrinks while pressed, with a light haptic tap.
 * The scale runs on an outer Animated.View; the Pressable inside keeps a plain style
 * (animated Pressables lose their style on web).
 */
export function PressableScale({
  scaleTo = 0.97,
  haptic = true,
  onPressIn,
  onPressOut,
  onPress,
  style,
  disabled,
  ...rest
}: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const { outer, inner } = split(typeof style === 'function' ? style({ pressed }) : style);

  return (
    <Animated.View style={[outer, animated]}>
      <Pressable
        disabled={disabled}
        onPressIn={(e) => {
          setPressed(true);
          if (!reduceMotion) scale.set(withSpring(scaleTo, motion.spring));
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          setPressed(false);
          scale.set(withSpring(1, motion.spring));
          onPressOut?.(e);
        }}
        onPress={(e) => {
          if (haptic) pressHaptic();
          onPress?.(e);
        }}
        style={[styles.fill, inner]}
        {...rest}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flexGrow: 1 } });
