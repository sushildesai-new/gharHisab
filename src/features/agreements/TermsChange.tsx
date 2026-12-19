import { ArrowRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { changedFields, type TermsField } from '@/domain/agreements';
import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import { formatDay, ordinal, weeklyOffLabel } from '@/features/employment/format';
import { formatINR } from '@/lib/currency';
import { colors, space } from '@/theme/tokens';

interface Terms {
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  paymentDueDay: number;
}

/** "What changes": each changed term as old → new, and the date it starts. */
export function TermsChange({
  before,
  after,
  effectiveFrom,
}: {
  before: Terms;
  after: Terms;
  effectiveFrom: ISODate;
}) {
  const { t } = useTranslation();
  const fields = changedFields(before, after);
  const label: Record<TermsField, string> = {
    monthlySalaryPaise: t('agreement.salary'),
    weeklyOffDays: t('agreement.weeklyOff'),
    paymentDueDay: t('agreement.payBy'),
  };
  const show = (f: TermsField, v: Terms) =>
    f === 'monthlySalaryPaise'
      ? formatINR(v.monthlySalaryPaise, { hidePaiseIfWhole: true })
      : f === 'weeklyOffDays'
        ? weeklyOffLabel(t, v.weeklyOffDays)
        : t('agreement.payByValue', { day: ordinal(v.paymentDueDay) });

  return (
    <Card>
      <Text variant="label" muted>
        {t('agreementChange.startsOn', { date: formatDay(effectiveFrom) })}
      </Text>
      {fields.map((f) => (
        <View key={f} style={styles.row}>
          <Text variant="body" muted>
            {label[f]}
          </Text>
          <View style={styles.values}>
            <Text variant="body" muted style={styles.old}>
              {show(f, before)}
            </Text>
            <ArrowRight size={16} color={colors.textMuted} accessibilityLabel={t('agreementChange.to')} />
            <Text variant="subtitle" color={colors.primary} style={styles.flex}>
              {show(f, after)}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.xs },
  values: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  old: { textDecorationLine: 'line-through' },
  flex: { flexShrink: 1 },
});
