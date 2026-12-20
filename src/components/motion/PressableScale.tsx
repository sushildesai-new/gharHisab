import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { pressHaptic } from './haptics';

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  haptic?: boolean;
}

/** A Pressable that dims a little while pressed, with a light haptic tap. No scaling or bounce. */
export function PressableScale({ haptic = true, onPress, style, ...rest }: PressableScaleProps) {
  return (
    <Pressable
      onPress={(e) => {
        if (haptic) pressHaptic();
        onPress?.(e);
      }}
      style={(state) => [typeof style === 'function' ? style(state) : style, state.pressed && { opacity: 0.85 }]}
      {...rest}
    />
  );
}
