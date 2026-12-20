import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { palette } from '@/theme/tokens';

/**
 * Original flat illustrations in the app palette (indigo, marigold, terracotta, leaf on paper).
 * Decorative only: hidden from screen readers.
 */

const ink = palette.indigo;
const gold = palette.marigold;
const clay = palette.terracotta;
const leaf = palette.leaf;
const paper = palette.paperDeep;

/** A diya flame that flickers gently (static when Reduce Motion is on). */
function Flame({ size }: { size: number }) {
  const reduceMotion = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    s.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.94, { duration: 360, easing: Easing.inOut(Easing.quad) }),
        withTiming(1.05, { duration: 300, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [reduceMotion, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: s.value }, { scaleX: 2 - s.value }] }));
  return (
    <Animated.View style={[{ width: size, height: size * 1.5, transformOrigin: 'bottom' }, style]}>
      <Svg width={size} height={size * 1.5} viewBox="0 0 20 30">
        <Path d="M10 0 C17 10 18 18 10 30 C2 18 3 10 10 0 Z" fill={gold} />
        <Path d="M10 10 C13 16 13 21 10 27 C7 21 7 16 10 10 Z" fill="#FFF3D6" />
      </Svg>
    </Animated.View>
  );
}

/** Welcome: a doorway with a torana garland, a tulsi pot and a lit diya on the step. */
export function WelcomeScene({ width = 260 }: { width?: number }) {
  const h = width * 0.92;
  const k = width / 260;
  return (
    <View style={{ width, height: h }} aria-hidden>
      <Svg width={width} height={h} viewBox="0 0 260 240">
        <Circle cx={130} cy={112} r={104} fill={paper} />
        {/* doorway */}
        <Path d="M78 214 V96 C78 62 102 42 130 42 C158 42 182 62 182 96 V214 Z" fill={ink} />
        <Path d="M92 214 V100 C92 74 109 58 130 58 C151 58 168 74 168 100 V214 Z" fill="#3E3990" />
        <Rect x={128} y={60} width={4} height={154} fill={ink} />
        <Circle cx={121} cy={150} r={3} fill={gold} />
        <Circle cx={139} cy={150} r={3} fill={gold} />
        {/* torana: marigold strings with mango leaves */}
        <Path d="M70 70 C100 86 160 86 190 70" stroke={clay} strokeWidth={2} fill="none" />
        {Array.from({ length: 9 }, (_, i) => {
          const x = 76 + i * 13.5;
          const y = 74 + Math.sin((i / 8) * Math.PI) * 10;
          return (
            <G key={i}>
              <Circle cx={x} cy={y} r={4.2} fill={i % 2 ? gold : clay} />
              {i % 2 === 0 ? <Path d={`M${x} ${y + 4} C${x - 4} ${y + 12} ${x} ${y + 18} ${x} ${y + 18} C${x} ${y + 18} ${x + 4} ${y + 12} ${x} ${y + 4} Z`} fill={leaf} /> : null}
            </G>
          );
        })}
        {/* step */}
        <Rect x={58} y={212} width={144} height={12} rx={6} fill={clay} />
        {/* rangoli dots on the step */}
        {[0, 1, 2, 3, 4].map((i) => (
          <Circle key={i} cx={102 + i * 14} cy={230} r={2.2} fill={gold} />
        ))}
        {/* tulsi pot */}
        <Path d="M196 212 L200 186 H232 L236 212 Z" fill={clay} />
        <Rect x={196} y={180} width={40} height={8} rx={3} fill="#A9442F" />
        <Path d="M216 180 C214 166 206 160 200 156 M216 180 C218 164 226 156 234 152 M216 180 V150" stroke={leaf} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Ellipse cx={200} cy={155} rx={7} ry={4} fill={leaf} transform="rotate(-30 200 155)" />
        <Ellipse cx={234} cy={151} rx={7} ry={4} fill={leaf} transform="rotate(25 234 151)" />
        <Ellipse cx={216} cy={148} rx={5} ry={7} fill={leaf} />
        {/* diya base */}
        <Path d="M30 202 C34 214 66 214 70 202 Z" fill={clay} />
        <Ellipse cx={50} cy={202} rx={20} ry={4} fill="#A9442F" />
      </Svg>
      <View style={[styles.flame, { left: 43 * k, top: 172 * k }]}>
        <Flame size={14 * k} />
      </View>
    </View>
  );
}

/** Empty: no helpers yet. A broom and a cooking pot leaning by a door, waiting. */
export function EmptyHelpersArt({ size = 132 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      <Circle cx={70} cy={70} r={62} fill={paper} />
      <Rect x={44} y={30} width={52} height={84} rx={26} fill={ink} />
      <Circle cx={84} cy={76} r={3} fill={gold} />
      <Path d="M28 112 L44 44" stroke={clay} strokeWidth={4} strokeLinecap="round" />
      <Path d="M18 116 L26 100 L40 104 L36 120 Z" fill={gold} />
      <Path d="M92 98 C92 116 124 116 124 98 Z" fill={clay} />
      <Rect x={90} y={94} width={36} height={6} rx={3} fill="#A9442F" />
      <Path d="M100 88 C102 82 98 80 100 74 M112 88 C114 82 110 80 112 74" stroke={palette.inkMuted} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Rect x={20} y={118} width={100} height={6} rx={3} fill={palette.line} />
    </Svg>
  );
}

/** Empty: no houses yet. Three little houses on a lane, one with a lit window. */
export function EmptyHousesArt({ size = 132 }: { size?: number }) {
  const house = (x: number, roof: string, lit: boolean, s = 1) => (
    <G transform={`translate(${x} ${118 - 46 * s}) scale(${s})`}>
      <Path d="M0 18 L20 0 L40 18 Z" fill={roof} />
      <Rect x={4} y={18} width={32} height={28} fill={palette.card} stroke={palette.line} strokeWidth={1.5} />
      <Rect x={15} y={30} width={10} height={16} rx={2} fill={ink} />
      <Rect x={8} y={23} width={7} height={6} rx={1} fill={lit ? gold : palette.line} />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      <Circle cx={70} cy={70} r={62} fill={paper} />
      {house(14, clay, false, 0.85)}
      {house(50, ink, true, 1.1)}
      {house(92, leaf, false, 0.85)}
      <Rect x={10} y={118} width={120} height={5} rx={2.5} fill={palette.line} />
    </Svg>
  );
}

/** Empty: no activity yet. A temple-style bell with soft dots. */
export function EmptyActivityArt({ size = 132 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      <Circle cx={70} cy={70} r={62} fill={paper} />
      <Path d="M70 22 V36" stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={70} cy={38} r={5} fill={gold} />
      <Path d="M46 92 C46 60 56 44 70 44 C84 44 94 60 94 92 Z" fill={gold} />
      <Rect x={40} y={90} width={60} height={8} rx={4} fill={clay} />
      <Circle cx={70} cy={106} r={6} fill={ink} />
      {[28, 112].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={60} r={2.5} fill={clay} />
          <Circle cx={x + (x < 70 ? 6 : -6)} cy={74} r={1.8} fill={ink} />
        </G>
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  flame: { position: 'absolute' },
});
