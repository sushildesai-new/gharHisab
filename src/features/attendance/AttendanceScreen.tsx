import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppHeader, Card, LoadError, Loading, Screen, Text } from '@/components/ui';
import type { DayStatus } from '@/domain/calendar';
import { useEmployment } from '@/features/employment/api';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatINR } from '@/lib/currency';
import { todayIST } from '@/lib/today';
import { colors, space, tones } from '@/theme/tokens';

import { monthRange } from './api';
import { DaySheet } from './DaySheet';
import { DAY_LOOK, MonthCalendar, stepMonth } from './MonthCalendar';
import { useMonthView, type MonthDay } from './useMonthView';

const LEGEND: DayStatus[] = ['absent', 'under_review', 'leave', 'owner_day_off', 'weekly_off'];

/**
 * The month calendar of one employment. Owners mark absences and days off; helpers see the
 * same days and can raise a concern about an absence. `?date=YYYY-MM-DD` opens that day.
 */
export function AttendanceScreen({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const { employmentId, date } = useLocalSearchParams<{ employmentId: string; date?: string }>();
  const employment = useEmployment(employmentId);
  const e = employment.data;
  const [month, setMonth] = useState(() => (date ?? todayIST()).slice(0, 7));
  const [openDate, setOpenDate] = useState<string | null>(date ?? null);
  const { view, today, isPending, isError, refetch } = useMonthView(e, month);
  useRefreshOnFocus(refetch, employment.refetch);

  if (employment.isPending || (isPending && !view)) return <Loading />;
  if (employment.isError || isError || !e) {
    return <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={refetch} />;
  }
  if (!view) return <Loading />;

  const { first, last } = monthRange(e.startDate, today);
  const prev = stepMonth(month, -1, first, last);
  const next = stepMonth(month, 1, first, last);
  const openDay: MonthDay | null = openDate ? (view.days.find((d) => d.date === openDate) ?? null) : null;
  const back = () =>
    router.canGoBack() ? router.back() : router.replace(role === 'owner' ? '/owner' : '/helper');
  const s = view.salary;

  return (
    <Screen>
      <AppHeader
        title={t('attendance.title')}
        context={e.counterpartName}
        onBack={back}
        backLabel={t('common.back')}
      />
      <Card>
        <MonthCalendar
          month={month}
          days={view.days}
          today={today}
          onPrev={prev ? () => setMonth(prev) : undefined}
          onNext={next ? () => setMonth(next) : undefined}
          onPressDay={(d) => setOpenDate(d.date)}
        />
        <Text variant="caption" muted>
          {t(role === 'owner' ? 'attendance.ownerTip' : 'attendance.helperTip')}
        </Text>
      </Card>

      <Card>
        <Text variant="subtitle">{t('attendance.thisMonth')}</Text>
        {LEGEND.map((status) => {
          const n = view.counts[status] ?? 0;
          const look = DAY_LOOK[status];
          const Icon = look.icon;
          const tone = look.tone ? tones[look.tone] : tones.neutral;
          return (
            <View key={status} style={styles.legendRow}>
              <View style={[styles.legendIcon, { backgroundColor: tone.bg }]}>
                {Icon ? <Icon size={14} strokeWidth={2.25} color={tone.fg} /> : null}
              </View>
              <Text variant="body" style={styles.flex}>
                {t(`status.${status}`)}
              </Text>
              <Text variant="label">{t('attendance.days', { count: n })}</Text>
            </View>
          );
        })}
        {s && s.deductionsPaise > 0 ? (
          <Text variant="body" color={colors.danger}>
            {t('attendance.deduction', {
              count: s.confirmedAbsenceDays,
              amount: formatINR(s.deductionsPaise, { hidePaiseIfWhole: true }),
            })}
          </Text>
        ) : null}
        {s && s.provisionalPaise > 0 ? (
          <Text variant="body" color={colors.warning}>
            {t('attendance.provisional', {
              count: s.underReviewDays,
              amount: formatINR(s.provisionalPaise, { hidePaiseIfWhole: true }),
            })}
          </Text>
        ) : null}
        <Text variant="caption" muted>
          {t('attendance.paidNote')}
        </Text>
      </Card>

      <DaySheet
        key={openDate ?? 'none'}
        day={openDay}
        role={role}
        employmentId={e.employmentId}
        counterpartName={e.counterpartName}
        today={today}
        onClose={() => setOpenDate(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  legendIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
