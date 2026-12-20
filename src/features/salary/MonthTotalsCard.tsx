import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ScallopEdge } from '@/components/art';
import { Card, MoneyText, Text } from '@/components/ui';
import { combineTotals } from '@/features/salary/totals';
import { formatINR } from '@/lib/currency';
import { colors, palette, radius, space } from '@/theme/tokens';

import { useSalaryOverview } from './api';

/**
 * This month across all helpers (owner) or all houses (helper), as the indigo hero card.
 * Amounts come from the server. Owner's big number: still to pay. Helper's: earned so far.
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
  const monthName = format(parseISO(`${month}-01`), 'MMMM');

  const stats: { label: string; value: string; dot?: string }[] = owner
    ? [
        { label: t('salary.earnedSoFar'), value: formatINR(total.earnedToDatePaise, { hidePaiseIfWhole: true }) },
        { label: t('salary.paid'), value: formatINR(total.paidPaise, { hidePaiseIfWhole: true }), dot: '#8FD3A8' },
      ]
    : [
        { label: t('salary.paidToYou'), value: formatINR(total.paidPaise, { hidePaiseIfWhole: true }), dot: '#8FD3A8' },
        { label: t('salary.stillToCome'), value: formatINR(total.pendingPaise, { hidePaiseIfWhole: true }) },
      ];

  return (
    <View>
      <Card variant="hero" style={styles.card}>
        <View style={styles.top}>
          <Text variant="label" muted style={styles.flex}>
            {t(owner ? 'ownerHome.toPayThisMonth' : 'helperHome.earnedThisMonth', { month: monthName })}
          </Text>
          <View style={styles.monthChip}>
            <Text variant="caption" color={colors.onMarigold} style={styles.chipText}>
              {monthName}
            </Text>
          </View>
        </View>
        <MoneyText paise={owner ? total.pendingPaise : total.earnedToDatePaise} hidePaiseIfWhole={false} />
        <View style={styles.stats}>
          {stats.map((s) => (
            <View key={s.label} style={styles.stat}>
              <View style={styles.statLabel}>
                {s.dot ? <View style={[styles.dot, { backgroundColor: s.dot }]} /> : null}
                <Text variant="caption" muted>
                  {s.label}
                </Text>
              </View>
              <Text variant="subtitle" style={styles.tabular}>
                {s.value}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text variant="caption" muted style={styles.flex}>
            {t(owner ? 'ownerHome.agreedTotal' : 'helperHome.agreedTotal')}
          </Text>
          <Text variant="label" style={styles.tabular}>
            {formatINR(agreedTotal, { hidePaiseIfWhole: true })}
          </Text>
        </View>
        {nextTotal !== agreedTotal ? (
          <Text variant="caption" color={palette.marigold}>
            {t('employment.totalFrom', {
              date: format(parseISO(nextMonth), 'd MMM'),
              amount: formatINR(nextTotal, { hidePaiseIfWhole: true }),
            })}
          </Text>
        ) : null}
        <ScallopEdge color={colors.bg} />
      </Card>
      {total.earlierPendingPaise > 0 || total.provisionalPaise > 0 ? (
        <Card variant="highlight" style={styles.notes}>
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
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, paddingBottom: space.xl + 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  monthChip: {
    backgroundColor: palette.marigold,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 3,
  },
  chipText: { fontFamily: 'NotoSans_600SemiBold' },
  stats: { flexDirection: 'row', gap: space.lg, marginTop: space.xs },
  stat: { flex: 1, gap: 2 },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tabular: { fontVariant: ['tabular-nums'] },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginVertical: space.xs },
  row: { flexDirection: 'row', alignItems: 'center' },
  notes: { marginTop: space.md, gap: space.xs },
});
