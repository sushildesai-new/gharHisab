import {
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  Plane,
  Umbrella,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { radius, space, tones, type Tone } from '@/theme/tokens';

import { Text } from './Text';

export type PillKind =
  | 'working'
  | 'weekly_off'
  | 'absent'
  | 'under_review'
  | 'leave'
  | 'owner_day_off'
  | 'not_employed'
  | 'paid'
  | 'pending';

/** Every status gets an icon and a word as well as a colour, so colour is never the only cue. */
const kinds: Record<PillKind, { tone: Tone; icon: LucideIcon }> = {
  working: { tone: 'success', icon: CircleCheck },
  paid: { tone: 'success', icon: CircleCheck },
  weekly_off: { tone: 'neutral', icon: CircleMinus },
  not_employed: { tone: 'neutral', icon: CircleMinus },
  absent: { tone: 'danger', icon: CircleX },
  under_review: { tone: 'warning', icon: Clock },
  pending: { tone: 'warning', icon: Clock },
  leave: { tone: 'primary', icon: Umbrella },
  owner_day_off: { tone: 'neutral', icon: Plane },
};

export function StatusPill({ kind, label }: { kind: PillKind; label: string }) {
  const { tone, icon: Icon } = kinds[kind];
  const { fg, bg } = tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]} accessible accessibilityLabel={label}>
      <Icon size={14} strokeWidth={2} color={fg} />
      <Text variant="caption" color={fg} style={styles.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    paddingHorizontal: space.sm + 2,
    paddingVertical: space.xs + 1,
    borderRadius: radius.pill,
  },
  text: { fontFamily: 'NotoSans_600SemiBold', letterSpacing: 0.2 },
});
