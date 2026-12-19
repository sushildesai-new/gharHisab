import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card, MoneyText, Text } from '@/components/ui';
import type { SalarySummary } from '@/domain/salary';
import { formatINR } from '@/lib/currency';
import { colors, space } from '@/theme/tokens';

/**
 * The month's money at a glance. One large number (what is still to be paid) and
 * labelled rows underneath, so each number says what it means.
 */
export function MoneySummary({ summary }: { summary: SalarySummary }) {
  const { t } = useTranslation();
  const overpaid = summary.overpaidPaise > 0;
  const rows: { label: string; value: string; color?: string }[] = [
    { label: t('salary.expected'), value: formatINR(summary.expectedPaise, { hidePaiseIfWhole: true }) },
    { label: t('salary.earnedSoFar'), value: formatINR(summary.earnedToDatePaise) },
  ];
  if (summary.deductionsPaise > 0) {
    rows.push({
      label: t('salary.deductions'),
      value: `−${formatINR(summary.deductionsPaise)}`,
      color: colors.danger,
    });
  }
  if (summary.provisionalPaise > 0) {
    rows.push({
      label: t('salary.underReview'),
      value: formatINR(summary.provisionalPaise),
      color: colors.warning,
    });
  }
  rows.push({ label: t('salary.paid'), value: formatINR(summary.paidPaise), color: colors.success });

  return (
    <Card>
      <View style={styles.hero}>
        <Text variant="label" muted>
          {overpaid ? t('salary.overpaid') : t('salary.pending')}
        </Text>
        <MoneyText paise={overpaid ? summary.overpaidPaise : summary.pendingPaise} hidePaiseIfWhole={false} />
      </View>
      <View style={styles.divider} />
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
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space.xs },
  divider: { height: 1, backgroundColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  value: { fontFamily: 'NotoSans_500Medium', fontVariant: ['tabular-nums'] },
});
