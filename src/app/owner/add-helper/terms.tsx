import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppHeader, Button, Chip, Input, Screen, Text } from '@/components/ui';
import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';
import { useAddHelperDraft } from '@/features/employment/draft';
import { DAY_KEYS, WEEK_ORDER } from '@/features/employment/format';
import { parseRupeesToPaise } from '@/lib/currency';
import { firstOfMonth, firstOfNextMonth, todayIST } from '@/lib/today';
import { colors, space } from '@/theme/tokens';

type StartChoice = 'thisMonth' | 'today' | 'nextMonth';

function startDateFor(choice: StartChoice): ISODate {
  const today = todayIST();
  if (choice === 'thisMonth') return firstOfMonth(today);
  if (choice === 'nextMonth') return firstOfNextMonth(today);
  return today;
}

/** Add helper, step 2 of 3: salary and schedule. */
export default function AddHelperStep2() {
  const { t } = useTranslation();
  const { draft, update } = useAddHelperDraft();
  const [salary, setSalary] = useState(
    draft.monthlySalaryPaise !== undefined ? String(draft.monthlySalaryPaise / 100) : '',
  );
  const [offs, setOffs] = useState<Weekday[]>(draft.weeklyOffDays ?? [0]);
  const [start, setStart] = useState<StartChoice>('thisMonth');
  const [payDay, setPayDay] = useState(String(draft.paymentDueDay ?? 5));
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!draft.helperName) return <Redirect href="/owner/add-helper" />;

  const toggleOff = (d: Weekday) =>
    setOffs((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  const next = () => {
    const e: Record<string, string> = {};
    const paise = parseRupeesToPaise(salary);
    const day = Number(payDay);
    if (!paise || paise < 100) e.salary = t('addHelper.salaryInvalid');
    if (offs.length > 6) e.offs = t('addHelper.weeklyOffInvalid');
    if (!Number.isInteger(day) || day < 1 || day > 31) e.payDay = t('addHelper.payDayInvalid');
    setErrors(e);
    if (Object.keys(e).length > 0 || !paise) return;
    update({
      monthlySalaryPaise: paise,
      weeklyOffDays: [...offs].sort(),
      startDate: startDateFor(start),
      paymentDueDay: day,
    });
    router.push('/owner/add-helper/review');
  };

  return (
    <Screen footer={<Button label={t('common.continue')} onPress={next} />}>
      <AppHeader
        title={t('addHelper.termsTitle')}
        context={t('addHelper.step', { current: 2, total: 3 })}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Input
        label={t('addHelper.salaryLabel')}
        prefix="₹"
        value={salary}
        onChangeText={setSalary}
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
              selected={offs.includes(d)}
              onPress={() => toggleOff(d)}
            />
          ))}
        </View>
        {errors.offs ? (
          <Text variant="caption" color={colors.danger}>
            {errors.offs}
          </Text>
        ) : null}
      </View>

      <View style={styles.group}>
        <Text variant="label">{t('addHelper.startLabel')}</Text>
        <View style={styles.chips}>
          {(['thisMonth', 'today', 'nextMonth'] as const).map((c) => (
            <Chip
              key={c}
              label={t(`addHelper.start${c[0].toUpperCase()}${c.slice(1)}` as 'addHelper.startToday')}
              selected={start === c}
              onPress={() => setStart(c)}
            />
          ))}
        </View>
      </View>

      <Input
        label={t('addHelper.payDayLabel')}
        hint={t('addHelper.payDayHint')}
        value={payDay}
        onChangeText={(v) => setPayDay(v.replace(/\D/g, '').slice(0, 2))}
        keyboardType="number-pad"
        maxLength={2}
        error={errors.payDay}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
