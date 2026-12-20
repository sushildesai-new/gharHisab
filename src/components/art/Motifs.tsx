import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, palette } from '@/theme/tokens';

/** A rangoli-style dotted divider: small dots with a slightly larger dot every fourth. */
export function DotRow({ color = colors.border, dots = 28 }: { color?: string; dots?: number }) {
  const w = dots * 10;
  return (
    <View style={styles.dotRow} aria-hidden>
      <Svg width="100%" height={8} viewBox={`0 0 ${w} 8`} preserveAspectRatio="none">
        {Array.from({ length: dots }, (_, i) => (
          <Circle key={i} cx={5 + i * 10} cy={4} r={i % 4 === 0 ? 2.4 : 1.4} fill={color} />
        ))}
      </Svg>
    </View>
  );
}

/** A faint grid of dots, laid behind hero cards. Fills its parent; never takes touches. */
export function DotField({ color = 'rgba(255,255,255,0.10)', gap = 18 }: { color?: string; gap?: number }) {
  const cols = 24;
  const rows = 14;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
      <Svg width={cols * gap} height={rows * gap}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => (
            <Circle
              key={`${r}-${c}`}
              cx={c * gap + (r % 2 ? gap / 2 : 0) + 6}
              cy={r * gap + 6}
              r={(r + c) % 5 === 0 ? 2 : 1.2}
              fill={color}
            />
          )),
        )}
      </Svg>
    </View>
  );
}

/** A hand-drawn underline, used under screen titles. */
export function Squiggle({ color = palette.marigold, width = 64 }: { color?: string; width?: number }) {
  return (
    <Svg width={width} height={10} viewBox="0 0 64 10">
      <Path
        d="M2 6 C10 1, 16 9, 24 5 S38 1, 46 5 S58 9, 62 4"
        stroke={color}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** A row of half circles, like the edge of a festival torana, along the bottom of a hero card. */
export function ScallopEdge({ color, size = 14 }: { color: string; size?: number }) {
  const count = 30;
  const w = count * size;
  return (
    <View pointerEvents="none" style={styles.scallop} aria-hidden>
      <Svg width="100%" height={size / 2} viewBox={`0 0 ${w} ${size / 2}`} preserveAspectRatio="none">
        <Path
          d={
            `M0 0 ` +
            Array.from({ length: count }, (_, i) => `A ${size / 2} ${size / 2} 0 0 0 ${(i + 1) * size} 0`).join(' ') +
            ' Z'
          }
          fill={color}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  dotRow: { height: 8, alignSelf: 'stretch' },
  scallop: { position: 'absolute', left: 0, right: 0, bottom: -6 },
});
