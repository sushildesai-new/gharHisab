import { router } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, StatusPill, Text } from '@/components/ui';
import type { DayStatus } from '@/domain/calendar';
import type { MyEmployment } from '@/features/employment/api';
import { formatINR } from '@/lib/currency';
import { todayIST } from '@/lib/today';
import { colors, space } from '@/theme/tokens';

import { useMonthView } from './useMonthView';

const SHOWN: DayStatus[] = ['absent', 'under_review', 'leave', 'owner_day_off'];

/** Route to the calendar of an employment, optionally opening one day. */
export function attendanceHref(e: Pick<MyEmployment, 'myRole' | 'employmentId'>, date?: string) {
  const params = date ? { employmentId: e.employmentId, date } : { employmentId: e.employmentId };
  return e.myRole === 'owner'
    ? ({ pathname: '/owner/helper/[employmentId]/attendance', params } as const)
    : ({ pathname: '/helper/house/[employmentId]/attendance', params } as const);
}

/** This month at a glance on a detail page, with the way into the calendar. */
export function AttendanceCard({ employment: e }: { employment: MyEmployment }) {
  const { t } = useTranslation();
  const owner = e.myRole === 'owner';
  const today = todayIST();
  const { view } = useMonthView(e, today.slice(0, 7));

  const todayInfo = view?.days.find((d) => d.date === today);
  const counts = SHOWN.filter((s) => (view?.counts[s] ?? 0) > 0);
  const s = view?.salary;

  return (
    <Card>
      <View style={styles.titleRow}>
        <CalendarDays size={22} color={colors.primary} />
        <Text variant="subtitle" style={styles.flex}>
          {t('attendance.thisMonth')}
        </Text>
      </View>
      {todayInfo && todayInfo.status !== 'not_employed' ? (
        <View style={styles.titleRow}>
          <Text variant="body" style={styles.flex}>
            {t('attendance.today')}
          </Text>
          <StatusPill kind={todayInfo.status} label={t(`status.${todayInfo.status}`)} />
        </View>
      ) : null}
      {view ? (
        counts.length === 0 ? (
          <Text variant="body" muted>
            {t('attendance.allNormal')}
          </Text>
        ) : (
          <View style={styles.pills}>
            {counts.map((status) => (
              <StatusPill
                key={status}
                kind={status}
                label={`${t(`status.${status}`)}: ${view.counts[status]}`}
              />
            ))}
          </View>
        )
      ) : null}
      {s && s.deductionsPaise > 0 ? (
        <Text variant="body" color={colors.danger}>
          {t('attendance.deduction', {
            count: s.confirmedAbsenceDays,
            amount: formatINR(s.deductionsPaise, { hidePaiseIfWhole: true }),
          })}
        </Text>
      ) : null}
      {owner && e.status === 'active' && todayInfo?.status === 'working' ? (
        <Button
          label={t('attendance.markTodayAbsent')}
          variant="secondary"
          onPress={() => router.push(attendanceHref(e, today))}
        />
      ) : null}
      <Button
        label={t('attendance.openCalendar')}
        variant="tertiary"
        onPress={() => router.push(attendanceHref(e))}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
