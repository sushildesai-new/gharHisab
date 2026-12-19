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
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { DayInfo, DayStatus } from '@/domain/calendar';
import { addMonths, dayOfWeek, type ISODate, type ISOMonth } from '@/domain/dates';
import { DAY_KEYS, WEEK_ORDER } from '@/features/employment/format';
import { colors, radius, space, tones, type Tone } from '@/theme/tokens';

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
      {weeks.map((week, i) => (
        <View key={i} style={styles.row}>
          {week.map((day, j) =>
            day ? (
              <DayCell
                key={day.date}
                day={day}
                isToday={day.date === today}
                selected={inRange(day.date)}
                enabled={!!onPressDay && (isDayEnabled ? isDayEnabled(day) : day.status !== 'not_employed')}
                onPress={() => onPressDay?.(day)}
              />
            ) : (
              <View key={`b${j}`} style={styles.cell} />
            ),
          )}
        </View>
      ))}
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
    <Pressable
      disabled={!enabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled, selected }}
      accessibilityLabel={`${format(parseISO(day.date), 'd MMMM')}, ${t(`status.${day.status}`)}`}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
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
          <Icon
            size={12}
            strokeWidth={2.25}
            color={selected ? colors.onPrimary : (tone?.fg ?? colors.neutral)}
          />
        ) : (
          <View style={styles.iconSpace} />
        )}
      </View>
    </Pressable>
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
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.nav, pressed && styles.pressed, !onPress && styles.navOff]}
    >
      <Icon size={22} color={onPress ? colors.text : colors.disabled} />
    </Pressable>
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
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  navOff: { opacity: 0.5 },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, aspectRatio: 1, padding: 2 },
  day: {
    flex: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  iconSpace: { height: 12 },
  today: { borderWidth: 2, borderColor: colors.primary },
  selected: { backgroundColor: colors.primary },
  pressed: { opacity: 0.6 },
});
