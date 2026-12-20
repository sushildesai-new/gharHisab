import { format, parseISO } from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  CircleX,
  Clock,
  Minus,
  Plane,
  Umbrella,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { SlideInLeft, SlideInRight, ZoomIn } from 'react-native-reanimated';

import { PressableScale, tapHaptic } from '@/components/motion';
import { Text } from '@/components/ui';
import type { DayInfo, DayStatus } from '@/domain/calendar';
import { addMonths, dayOfWeek, type ISODate, type ISOMonth } from '@/domain/dates';
import { DAY_KEYS, WEEK_ORDER } from '@/features/employment/format';
import { colors, motion, palette, radius, space, tones, type Tone } from '@/theme/tokens';

/** Colour + icon per status. Icons make sure colour is never the only cue. */
export const DAY_LOOK: Record<DayStatus, { tone: Tone | null; icon: LucideIcon | null }> = {
  working: { tone: null, icon: null },
  not_employed: { tone: null, icon: null },
  weekly_off: { tone: 'neutral', icon: Minus },
  absent: { tone: 'danger', icon: CircleX },
  under_review: { tone: 'warning', icon: Clock },
  leave: { tone: 'primary', icon: Umbrella },
  owner_day_off: { tone: 'neutral', icon: Plane },
};

export function MonthCalendar({
  month,
  days,
  today,
  range,
  onPrev,
  onNext,
  onPressDay,
  isDayEnabled,
}: {
  month: ISOMonth;
  days: DayInfo[];
  today: ISODate;
  /** Highlighted range (leave selection). */
  range?: { start: ISODate | null; end: ISODate | null };
  onPrev?: () => void;
  onNext?: () => void;
  onPressDay?: (day: DayInfo) => void;
  isDayEnabled?: (day: DayInfo) => boolean;
}) {
  const { t } = useTranslation();
  // Grid starts on Monday (WEEK_ORDER), with blanks before the 1st.
  const lead = WEEK_ORDER.indexOf(dayOfWeek(`${month}-01`) as (typeof WEEK_ORDER)[number]);
  const cells: (DayInfo | null)[] = [...Array<null>(lead).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const inRange = (d: ISODate) =>
    !!range?.start && (range.end ? d >= range.start && d <= range.end : d === range.start);

  // Slide the grid in from the side we are moving towards.
  const [shown, setShown] = useState(month);
  const [direction, setDirection] = useState<1 | -1>(1);
  if (shown !== month) {
    setDirection(month > shown ? 1 : -1);
    setShown(month);
  }

  // Swipe left/right to change month (same as the arrows).
  const swipe = usePanGesture({
    activeOffsetX: [-24, 24],
    failOffsetY: [-14, 14],
    runOnJS: true,
    onDeactivate: (e) => {
      if (e.translationX < -48 && onNext) {
        tapHaptic();
        onNext();
      } else if (e.translationX > 48 && onPrev) {
        tapHaptic();
        onPrev();
      }
    },
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <NavButton icon={ChevronLeft} label={t('attendance.prevMonth')} onPress={onPrev} />
        <Text variant="subtitle" accessibilityRole="header">
          {format(parseISO(`${month}-01`), 'MMMM yyyy')}
        </Text>
        <NavButton icon={ChevronRight} label={t('attendance.nextMonth')} onPress={onNext} />
      </View>
      <View style={styles.row}>
        {WEEK_ORDER.map((d) => (
          <Text key={d} variant="caption" muted style={styles.weekday}>
            {t(`weekdayShort.${DAY_KEYS[d]}`)}
          </Text>
        ))}
      </View>
      <GestureDetector gesture={swipe}>
        <Animated.View
          key={month}
          entering={(direction === 1 ? SlideInRight : SlideInLeft)
            .springify()
            .damping(motion.spring.damping + 6)}
          style={styles.grid}
        >
          {weeks.map((week, i) => (
            <View key={i} style={styles.row}>
              {week.map((day, j) =>
                day ? (
                  <DayCell
                    key={day.date}
                    day={day}
                    isToday={day.date === today}
                    selected={inRange(day.date)}
                    enabled={
                      !!onPressDay && (isDayEnabled ? isDayEnabled(day) : day.status !== 'not_employed')
                    }
                    onPress={() => onPressDay?.(day)}
                  />
                ) : (
                  <View key={`b${j}`} style={styles.cell} />
                ),
              )}
            </View>
          ))}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function DayCell({
  day,
  isToday,
  selected,
  enabled,
  onPress,
}: {
  day: DayInfo;
  isToday: boolean;
  selected: boolean;
  enabled: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const look = DAY_LOOK[day.status];
  const tone = look.tone ? tones[look.tone] : null;
  const Icon = look.icon;
  const dim = day.status === 'not_employed';
  const num = Number(day.date.slice(8));
  return (
    <PressableScale
      disabled={!enabled}
      onPress={onPress}
      haptic={false}
      scaleTo={0.88}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled, selected }}
      accessibilityLabel={`${format(parseISO(day.date), 'd MMMM')}, ${t(`status.${day.status}`)}`}
      style={styles.cell}
    >
      <View
        style={[
          styles.day,
          tone && { backgroundColor: tone.bg },
          isToday && styles.today,
          selected && styles.selected,
        ]}
      >
        <Text
          variant="label"
          color={selected ? colors.onPrimary : dim ? colors.disabled : tone ? tone.fg : colors.text}
        >
          {num}
        </Text>
        {Icon ? (
          <Animated.View entering={ZoomIn.springify().damping(motion.bouncy.damping)}>
            <Icon
              size={12}
              strokeWidth={2.25}
              color={selected ? colors.onPrimary : (tone?.fg ?? colors.neutral)}
            />
          </Animated.View>
        ) : (
          <View style={styles.iconSpace} />
        )}
      </View>
    </PressableScale>
  );
}

function NavButton({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
}) {
  return (
    <PressableScale
      disabled={!onPress}
      onPress={onPress}
      haptic={false}
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={[styles.nav, !onPress && styles.navOff]}
    >
      <Icon size={22} strokeWidth={2} color={onPress ? colors.primary : colors.disabled} />
    </PressableScale>
  );
}

/** Step a month within [first, last]; returns undefined at the edge so the arrow greys out. */
export function stepMonth(month: ISOMonth, delta: number, first: ISOMonth, last: ISOMonth) {
  const next = addMonths(month, delta);
  return next < first || next > last ? undefined : next;
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.sm,
  },
  nav: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  grid: { gap: 2 },
  navOff: { opacity: 0.5 },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, aspectRatio: 1, padding: 2 },
  day: {
    flex: 1,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  iconSpace: { height: 12 },
  today: { borderWidth: 2.5, borderColor: palette.marigold },
  selected: { backgroundColor: colors.primary },
});
