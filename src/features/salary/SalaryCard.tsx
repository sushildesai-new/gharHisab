import { format, parseISO } from 'date-fns';
import { router } from 'expo-router';
import { IndianRupee } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { addMonths, daysInMonth, parseMonth } from '@/domain/dates';
import type { MyEmployment } from '@/features/employment/api';
import { formatINR } from '@/lib/currency';
import { todayIST } from '@/lib/today';
import { colors, space } from '@/theme/tokens';

import { useSalary } from './api';
import { SalaryHero } from './MonthStatement';

export function salaryHref(e: Pick<MyEmployment, 'myRole' | 'employmentId'>, month?: string) {
  const params = month ? { employmentId: e.employmentId, month } : { employmentId: e.employmentId };
  return e.myRole === 'owner'
    ? ({ pathname: '/owner/helper/[employmentId]/salary', params } as const)
    : ({ pathname: '/helper/house/[employmentId]/salary', params } as const);
}

/** "Pay by 5 Jan": the agreed payment day of the month after `month` (clamped to its length). */
export function dueDate(month: string, dueDay: number) {
  const next = addMonths(month, 1);
  const { year, month: mm } = parseMonth(next);
  return `${next}-${String(Math.min(dueDay, daysInMonth(year, mm))).padStart(2, '0')}`;
}

/** This month's money on a detail page. */
export function SalaryCard({ employment: e }: { employment: MyEmployment }) {
  const { t } = useTranslation();
  const owner = e.myRole === 'owner';
  const month = (e.endDate && e.endDate < todayIST() ? e.endDate : todayIST()).slice(0, 7);
  const { data: s } = useSalary(e.employmentId, month);

  return (
    <Card>
      <View style={styles.titleRow}>
        <IndianRupee size={22} color={colors.primary} />
        <Text variant="subtitle" style={styles.flex}>
          {t('salary.cardTitle', { month: format(parseISO(`${month}-01`), 'MMMM') })}
        </Text>
      </View>
      {s ? (
        <>
          <SalaryHero salary={s} />
          <View style={styles.row}>
            <Text variant="body" muted style={styles.flex}>
              {t('salary.earnedSoFar')}
            </Text>
            <Text variant="body">{formatINR(s.earnedToDatePaise)}</Text>
          </View>
          <View style={styles.row}>
            <Text variant="body" muted style={styles.flex}>
              {t('salary.paid')}
            </Text>
            <Text variant="body" color={colors.success}>
              {formatINR(s.paidPaise)}
            </Text>
          </View>
          {e.paymentDueDay && s.status === 'open' ? (
            <Text variant="caption" muted>
              {t('salary.dueBy', { date: format(parseISO(dueDate(month, e.paymentDueDay)), 'd MMM') })}
            </Text>
          ) : null}
          {s.earlierPendingPaise > 0 ? (
            <Text variant="body" color={colors.warning}>
              {t('salary.earlierPending', { amount: formatINR(s.earlierPendingPaise) })}
            </Text>
          ) : null}
        </>
      ) : null}
      {owner ? (
        <Button
          label={t('payments.record')}
          onPress={() =>
            router.push({
              pathname: '/owner/helper/[employmentId]/pay',
              params: { employmentId: e.employmentId },
            })
          }
        />
      ) : null}
      <Button
        label={t('salary.seeMonth')}
        variant="tertiary"
        onPress={() => router.push(salaryHref(e, month))}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});

// Exported for the pay screen: months a payment can go to (start month .. this/end month), newest first.
export function payableMonths(e: Pick<MyEmployment, 'startDate' | 'endDate'>, today: string) {
  const last = (e.endDate && e.endDate < today ? e.endDate : today).slice(0, 7);
  const first = e.startDate.slice(0, 7);
  const out: string[] = [];
  for (let m = last; m >= first && out.length < 3; m = addMonths(m, -1)) out.push(m);
  return out;
}
