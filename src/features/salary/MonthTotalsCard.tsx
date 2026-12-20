import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card, MoneyText, Text } from '@/components/ui';
import { combineTotals } from '@/features/salary/totals';
import { formatINR } from '@/lib/currency';
import { colors } from '@/theme/tokens';

import { useSalaryOverview } from './api';

/**
 * This month across all helpers (owner) or all houses (helper). Amounts come from the server.
 * Owner's big number: still to pay. Helper's big number: earned so far.
 */
export function MonthTotalsCard({
  role,
  month,
  agreedTotal,
  nextTotal,
  nextMonth,
}: {
  role: 'owner' | 'helper';
  month: string;
  agreedTotal: number;
  nextTotal: number;
  nextMonth: string;
}) {
  const { t } = useTranslation();
  const overview = useSalaryOverview(month);
  const mine = (overview.data ?? []).filter((r) => r.role === role).map((r) => r.salary);
  const total = combineTotals(mine);
  const owner = role === 'owner';

  const rows: { label: string; value: string; color?: string }[] = owner
    ? [
        { label: t('salary.earnedSoFar'), value: formatINR(total.earnedToDatePaise) },
        { label: t('salary.paid'), value: formatINR(total.paidPaise), color: colors.success },
      ]
    : [
        { label: t('salary.paidToYou'), value: formatINR(total.paidPaise), color: colors.success },
        { label: t('salary.stillToCome'), value: formatINR(total.pendingPaise) },
      ];
  rows.push({
    label: t(owner ? 'ownerHome.agreedTotal' : 'helperHome.agreedTotal'),
    value: formatINR(agreedTotal, { hidePaiseIfWhole: true }),
  });

  return (
    <Card>
      <Text variant="label" muted>
        {t(owner ? 'ownerHome.toPayThisMonth' : 'helperHome.earnedThisMonth', {
          month: format(parseISO(`${month}-01`), 'MMMM'),
        })}
      </Text>
      <MoneyText paise={owner ? total.pendingPaise : total.earnedToDatePaise} hidePaiseIfWhole={false} />
      {rows.map((r) => (
        <View key={r.label} style={styles.row}>
          <Text variant="body" muted style={styles.flex}>
            {r.label}
          </Text>
          <Text variant="body" color={r.color} style={styles.value}>
            {r.value}
          </Text>
        </View>
      ))}
      {total.earlierPendingPaise > 0 ? (
        <Text variant="body" color={colors.warning}>
          {t(owner ? 'salary.earlierPending' : 'salary.earlierPendingHelper', {
            amount: formatINR(total.earlierPendingPaise),
          })}
        </Text>
      ) : null}
      {total.provisionalPaise > 0 ? (
        <Text variant="caption" color={colors.warning}>
          {t('salary.underReviewTotal', { amount: formatINR(total.provisionalPaise) })}
        </Text>
      ) : null}
      {nextTotal !== agreedTotal ? (
        <Text variant="body" color={colors.primary}>
          {t('employment.totalFrom', {
            date: format(parseISO(nextMonth), 'd MMM'),
            amount: formatINR(nextTotal, { hidePaiseIfWhole: true }),
          })}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  value: { fontVariant: ['tabular-nums'] },
});
