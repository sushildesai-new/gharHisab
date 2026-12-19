import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Chip, Input, Text } from '@/components/ui';
import type { Weekday } from '@/domain/types';
import { DAY_KEYS, WEEK_ORDER } from '@/features/employment/format';
import { parseRupeesToPaise } from '@/lib/currency';
import { colors, space } from '@/theme/tokens';

/** What the user is typing. Kept as strings so half-typed values stay editable. */
export interface TermsFormValues {
  salary: string;
  weeklyOffDays: Weekday[];
  payDay: string;
}

export interface ValidTerms {
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  paymentDueDay: number;
}

export type TermsErrors = Partial<Record<keyof TermsFormValues, string>>;

export function termsToForm(t: ValidTerms): TermsFormValues {
  return {
    salary: (t.monthlySalaryPaise / 100).toString(),
    weeklyOffDays: [...t.weeklyOffDays],
    payDay: String(t.paymentDueDay),
  };
}

/** Same limits as the database (private.validate_terms). */
export function validateTerms(
  t: TFunction,
  v: TermsFormValues,
): { terms: ValidTerms; errors?: undefined } | { terms?: undefined; errors: TermsErrors } {
  const errors: TermsErrors = {};
  const paise = parseRupeesToPaise(v.salary);
  const day = Number(v.payDay);
  if (!paise || paise < 100 || paise > 100000000) errors.salary = t('addHelper.salaryInvalid');
  if (v.weeklyOffDays.length > 6) errors.weeklyOffDays = t('addHelper.weeklyOffInvalid');
  if (!Number.isInteger(day) || day < 1 || day > 31) errors.payDay = t('addHelper.payDayInvalid');
  if (Object.keys(errors).length > 0 || !paise) return { errors };
  return {
    terms: {
      monthlySalaryPaise: paise,
      weeklyOffDays: [...v.weeklyOffDays].sort((a, b) => a - b),
      paymentDueDay: day,
    },
  };
}

/** Salary, weekly off days and pay-by day. */
export function TermsFields({
  values,
  errors,
  onChange,
}: {
  values: TermsFormValues;
  errors: TermsErrors;
  onChange: (next: TermsFormValues) => void;
}) {
  const { t } = useTranslation();
  const toggleOff = (d: Weekday) =>
    onChange({
      ...values,
      weeklyOffDays: values.weeklyOffDays.includes(d)
        ? values.weeklyOffDays.filter((x) => x !== d)
        : [...values.weeklyOffDays, d],
    });

  return (
    <>
      <Input
        label={t('addHelper.salaryLabel')}
        prefix="₹"
        value={values.salary}
        onChangeText={(salary) => onChange({ ...values, salary })}
        keyboardType="decimal-pad"
        placeholder="5,000"
        maxLength={12}
        error={errors.salary}
      />

      <View style={styles.group}>
        <Text variant="label">{t('addHelper.weeklyOffLabel')}</Text>
        <Text variant="caption" muted>
          {t('addHelper.weeklyOffHint')}
        </Text>
        <View style={styles.chips}>
          {WEEK_ORDER.map((d) => (
            <Chip
              key={d}
              label={t(`weekdayShort.${DAY_KEYS[d]}`)}
              accessibilityLabel={t(`weekdayLong.${DAY_KEYS[d]}`)}
              selected={values.weeklyOffDays.includes(d)}
              onPress={() => toggleOff(d)}
            />
          ))}
        </View>
        {errors.weeklyOffDays ? (
          <Text variant="caption" color={colors.danger}>
            {errors.weeklyOffDays}
          </Text>
        ) : null}
      </View>

      <Input
        label={t('addHelper.payDayLabel')}
        hint={t('addHelper.payDayHint')}
        value={values.payDay}
        onChangeText={(v) => onChange({ ...values, payDay: v.replace(/\D/g, '').slice(0, 2) })}
        keyboardType="number-pad"
        maxLength={2}
        error={errors.payDay}
      />
    </>
  );
}

export const termsFieldStyles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
const styles = termsFieldStyles;
