import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, MoneyText, StatusPill, Text } from '@/components/ui';
import type { ExplanationLine } from '@/domain/salary';
import { formatINR } from '@/lib/currency';
import { colors, space } from '@/theme/tokens';

import type { BonusRow, MonthSalary, PaymentRow } from './api';
import { explainLine } from './explain';

export const monthLabel = (m: string) => format(parseISO(`${m}-01`), 'MMMM yyyy');

/** Big number for a month: what is still to pay, paid extra, or settled. */
export function SalaryHero({ salary }: { salary: MonthSalary }) {
  const { t } = useTranslation();
  const settled = salary.status === 'settled';
  const overpaid = salary.overpaidPaise > 0;
  return (
    <View style={styles.hero}>
      <View style={styles.row}>
        <Text variant="label" muted style={styles.flex}>
          {overpaid ? t('salary.overpaid') : t('salary.pending')}
        </Text>
        {settled ? (
          <StatusPill kind="paid" label={t('salary.settled')} />
        ) : salary.pendingPaise === 0 && salary.payablePaise > 0 ? (
          <StatusPill kind="paid" label={t('salary.paidInFull')} />
        ) : null}
      </View>
      <MoneyText
        paise={overpaid ? salary.overpaidPaise : salary.pendingPaise}
        color={overpaid ? colors.primary : undefined}
      />
      {overpaid ? (
        <Text variant="caption" muted>
          {t('salary.overpaidHint')}
        </Text>
      ) : null}
    </View>
  );
}

/** The month's numbers row by row, how they were worked out, and the payments. */
export function MonthStatement({
  salary,
  lines,
  payments,
  bonuses,
  onPressPayment,
  onPressBonus,
}: {
  salary: MonthSalary;
  lines: ExplanationLine[];
  payments: PaymentRow[];
  bonuses: BonusRow[];
  onPressPayment?: (p: PaymentRow) => void;
  onPressBonus?: (b: BonusRow) => void;
}) {
  const { t } = useTranslation();
  const how = lines.filter((l) => l.key !== 'bonus');
  const rows: { label: string; value: string; color?: string; strong?: boolean }[] = [
    {
      label:
        salary.activeDays < salary.daysInMonth
          ? t('salary.forDays', { count: salary.activeDays })
          : t('salary.expected'),
      value: formatINR(salary.expectedPaise),
    },
  ];
  if (salary.deductionsPaise > 0) {
    rows.push({
      label: t('salary.absentDays', { count: salary.absentDays }),
      value: `−${formatINR(salary.deductionsPaise)}`,
      color: colors.danger,
    });
  }
  if (salary.bonusPaise > 0) {
    rows.push({ label: t('salary.bonus'), value: `+${formatINR(salary.bonusPaise)}`, color: colors.success });
  }
  rows.push({ label: t('salary.monthTotal'), value: formatINR(salary.payablePaise), strong: true });
  if (salary.creditPaise > 0) {
    rows.push({
      label: t('salary.credit'),
      value: `−${formatINR(salary.creditPaise)}`,
      color: colors.primary,
    });
  }
  rows.push({ label: t('salary.paid'), value: `−${formatINR(salary.paidPaise)}`, color: colors.success });

  return (
    <>
      <Card>
        <SalaryHero salary={salary} />
        <View style={styles.divider} />
        {rows.map((r) => (
          <View key={r.label} style={styles.row}>
            <Text variant={r.strong ? 'label' : 'body'} muted={!r.strong} style={styles.flex}>
              {r.label}
            </Text>
            <Text variant={r.strong ? 'label' : 'body'} color={r.color} style={styles.value}>
              {r.value}
            </Text>
          </View>
        ))}
        {salary.provisionalPaise > 0 ? (
          <Text variant="body" color={colors.warning}>
            {t('attendance.provisional', {
              count: salary.underReviewDays,
              amount: formatINR(salary.provisionalPaise, { hidePaiseIfWhole: true }),
            })}
          </Text>
        ) : null}
        {salary.status === 'open' &&
        salary.earnedToDatePaise < salary.payablePaise &&
        salary.pendingPaise > 0 ? (
          <Text variant="caption" muted>
            {t('salary.earnedHint', { amount: formatINR(salary.earnedToDatePaise) })}
          </Text>
        ) : null}
      </Card>

      {how.length > 0 || bonuses.length > 0 ? (
        <Card>
          <Text variant="subtitle">{t('salary.howTitle')}</Text>
          {how.map((l, i) => (
            <Text key={i} variant="body" muted>
              {explainLine(t, l)}
            </Text>
          ))}
          {bonuses.map((b) => {
            const text = explainLine(t, { key: 'bonus', amountPaise: b.amountPaise, note: b.note });
            return onPressBonus ? (
              <Pressable
                key={b.id}
                accessibilityRole="button"
                accessibilityHint={t('salary.tapToRemoveBonus')}
                onPress={() => onPressBonus(b)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text variant="body" color={colors.success}>
                  {text}
                </Text>
              </Pressable>
            ) : (
              <Text key={b.id} variant="body" color={colors.success}>
                {text}
              </Text>
            );
          })}
        </Card>
      ) : null}

      <Card>
        <Text variant="subtitle">{t('payments.title')}</Text>
        {payments.length === 0 ? (
          <Text variant="body" muted>
            {t('payments.none')}
          </Text>
        ) : (
          payments.map((p) => {
            const reversed = p.status === 'reversed';
            const content = (
              <View style={styles.payment}>
                <View style={styles.row}>
                  <Text
                    variant="label"
                    style={[styles.flex, reversed && styles.struck]}
                    color={reversed ? colors.textMuted : undefined}
                  >
                    {formatINR(p.amountPaise)}
                  </Text>
                  {p.kind === 'advance' ? <StatusPill kind="pending" label={t('payments.advance')} /> : null}
                  {reversed ? <StatusPill kind="not_employed" label={t('payments.reversed')} /> : null}
                </View>
                <Text variant="body" muted>
                  {[format(parseISO(p.paidOn), 'd MMM'), t(`payments.method.${p.method}`), p.note]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                {p.reversalReason ? (
                  <Text variant="caption" muted>
                    {t('payments.reversedBecause', { reason: p.reversalReason })}
                  </Text>
                ) : null}
              </View>
            );
            return onPressPayment && !reversed ? (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityHint={t('payments.tapToReverse')}
                onPress={() => onPressPayment(p)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                {content}
              </Pressable>
            ) : (
              <View key={p.id}>{content}</View>
            );
          })
        )}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  value: { fontVariant: ['tabular-nums'] },
  divider: { height: 1, backgroundColor: colors.border },
  payment: { gap: 2, paddingVertical: space.xs },
  struck: { textDecorationLine: 'line-through' },
  pressed: { opacity: 0.6 },
});
