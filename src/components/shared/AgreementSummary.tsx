import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import type { WorkType } from '@/features/employment/api';
import { formatDay, ordinal, weeklyOffLabel, workTypeLabel } from '@/features/employment/format';
import { formatINR } from '@/lib/currency';
import { colors, space } from '@/theme/tokens';

export interface AgreementTerms {
  workType: WorkType;
  workTypeOther: string | null;
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  startDate: ISODate;
  paymentDueDay: number;
}

/** The agreed terms in plain words, plus (optionally) how salary is worked out. */
export function AgreementSummary({
  terms,
  showRules = false,
}: {
  terms: AgreementTerms;
  showRules?: boolean;
}) {
  const { t } = useTranslation();
  const rows = [
    { label: t('agreement.work'), value: workTypeLabel(t, terms.workType, terms.workTypeOther) },
    {
      label: t('agreement.salary'),
      value: formatINR(terms.monthlySalaryPaise, { hidePaiseIfWhole: true }),
    },
    { label: t('agreement.weeklyOff'), value: weeklyOffLabel(t, terms.weeklyOffDays) },
    { label: t('agreement.start'), value: formatDay(terms.startDate) },
    { label: t('agreement.payBy'), value: t('agreement.payByValue', { day: ordinal(terms.paymentDueDay) }) },
  ];
  return (
    <>
      <Card>
        {rows.map((r) => (
          <View key={r.label} style={styles.row}>
            <Text variant="body" muted style={styles.label}>
              {r.label}
            </Text>
            <Text variant="body" style={styles.value}>
              {r.value}
            </Text>
          </View>
        ))}
      </Card>
      {showRules ? (
        <Card style={styles.rules}>
          <Text variant="subtitle">{t('agreement.rulesTitle')}</Text>
          {[t('agreement.ruleFullMonth'), t('agreement.ruleWeeklyOff'), t('agreement.ruleAbsence')].map(
            (rule) => (
              <View key={rule} style={styles.bullet}>
                <Text variant="body" color={colors.primary}>
                  •
                </Text>
                <Text variant="body" style={styles.flex}>
                  {rule}
                </Text>
              </View>
            ),
          )}
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  label: { flex: 1 },
  value: { flex: 1.4, textAlign: 'right', fontFamily: 'NotoSans_500Medium' },
  rules: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  bullet: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
});
