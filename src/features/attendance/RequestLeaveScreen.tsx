import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppHeader, Button, Card, Chip, Input, LoadError, Loading, Screen, Text } from '@/components/ui';
import { toEngineVersions } from '@/domain/agreements';
import { countLeaveDays } from '@/domain/calendar';
import { addMonths, type ISODate } from '@/domain/dates';
import { useAgreements } from '@/features/agreements/api';
import { useEmployment } from '@/features/employment/api';
import { errorMessage } from '@/lib/errors';
import { todayIST } from '@/lib/today';
import { colors, space } from '@/theme/tokens';

import { useRequestLeave, type LeaveReason } from './api';
import { formatRange } from './LeaveSection';
import { MonthCalendar, stepMonth } from './MonthCalendar';
import { useMonthView } from './useMonthView';

const REASONS: LeaveReason[] = ['personal', 'family', 'illness', 'other'];

/** Helper asks for leave: pick the first and last day on the calendar, a reason, an optional note. */
export function RequestLeaveScreen() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const employment = useEmployment(employmentId);
  const e = employment.data;
  const today = todayIST();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [start, setStart] = useState<ISODate | null>(null);
  const [end, setEnd] = useState<ISODate | null>(null);
  const [reason, setReason] = useState<LeaveReason | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { view, isPending, isError, refetch } = useMonthView(e, month);
  const agreements = useAgreements(employmentId);
  const request = useRequestLeave();

  if (employment.isPending || isPending) return <Loading />;
  if (employment.isError || isError || !e || !view) {
    return <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={refetch} />;
  }

  // Leave can start from the 1st of last month (rule D5) and be planned up to a year ahead.
  const earliest = [`${addMonths(today.slice(0, 7), -1)}-01`, e.startDate].sort()[1];
  const first = earliest.slice(0, 7);
  const last = addMonths(today.slice(0, 7), 12);
  const prev = stepMonth(month, -1, first, last);
  const next = stepMonth(month, 1, first, last);

  const pick = (date: ISODate) => {
    setError(null);
    if (!start || end || date < start) {
      setStart(date);
      setEnd(null);
    } else {
      setEnd(date);
    }
  };
  const rangeEnd = end ?? start;
  const leaveDays =
    start && rangeEnd && agreements.data
      ? countLeaveDays({
          start,
          end: rangeEnd,
          employment: { startDate: e.startDate, endDate: e.endDate },
          agreements: toEngineVersions(agreements.data),
        })
      : 0;

  const submit = () => {
    if (!start || !rangeEnd) return setError(t('leave.pickDates'));
    if (!reason) return setError(t('leave.pickReason'));
    if (leaveDays === 0) return setError(t('errors.no_workdays'));
    request.mutate(
      { employmentId: e.employmentId, start, end: rangeEnd, reason, note },
      { onSuccess: () => router.back(), onError: (err) => setError(errorMessage(t, err)) },
    );
  };

  return (
    <Screen
      footer={
        <Button
          label={t('leave.send', { name: e.counterpartName })}
          loading={request.isPending}
          onPress={submit}
        />
      }
    >
      <AppHeader
        title={t('leave.requestTitle')}
        context={e.counterpartName}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Card>
        <Text variant="label">{start && !end ? t('leave.pickEnd') : t('leave.pickStart')}</Text>
        <MonthCalendar
          month={month}
          days={view.days}
          today={today}
          range={{ start, end: rangeEnd }}
          onPrev={prev ? () => setMonth(prev) : undefined}
          onNext={next ? () => setMonth(next) : undefined}
          onPressDay={(d) => pick(d.date)}
          isDayEnabled={(d) => d.status !== 'not_employed' && d.date >= earliest}
        />
        {start && rangeEnd ? (
          <View style={styles.summary}>
            <Text variant="subtitle">{formatRange(start, rangeEnd)}</Text>
            <Text variant="body">{t('leave.days', { count: leaveDays })}</Text>
            <Text variant="caption" muted>
              {t('leave.countNote')}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={styles.group}>
        <Text variant="label">{t('leave.reasonLabel')}</Text>
        <View style={styles.chips}>
          {REASONS.map((r) => (
            <Chip
              key={r}
              label={t(`leave.reason.${r}`)}
              selected={reason === r}
              onPress={() => setReason(r)}
            />
          ))}
        </View>
      </View>
      <Input label={t('leave.noteLabel')} value={note} onChangeText={setNote} maxLength={300} multiline />
      {error ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: space.xs, paddingTop: space.sm },
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
