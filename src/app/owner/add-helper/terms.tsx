import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppHeader, Button, Chip, Screen, Text } from '@/components/ui';
import type { ISODate } from '@/domain/dates';
import {
  TermsFields,
  termsFieldStyles as styles,
  validateTerms,
  type TermsErrors,
  type TermsFormValues,
} from '@/features/agreements/TermsFields';
import { useAddHelperDraft } from '@/features/employment/draft';
import { firstOfMonth, firstOfNextMonth, todayIST } from '@/lib/today';

type StartChoice = 'thisMonth' | 'today' | 'nextMonth';
const START_LABELS = {
  thisMonth: 'addHelper.startThisMonth',
  today: 'addHelper.startToday',
  nextMonth: 'addHelper.startNextMonth',
} as const;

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
  const [values, setValues] = useState<TermsFormValues>({ salary: '', weeklyOffDays: [0], payDay: '5' });
  const [errors, setErrors] = useState<TermsErrors>({});
  const [start, setStart] = useState<StartChoice>('thisMonth');

  if (!draft.helperName) return <Redirect href="/owner/add-helper" />;

  const next = () => {
    const result = validateTerms(t, values);
    setErrors(result.errors ?? {});
    if (!result.terms) return;
    update({ ...result.terms, startDate: startDateFor(start) });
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
      <TermsFields values={values} errors={errors} onChange={setValues} />
      <View style={styles.group}>
        <Text variant="label">{t('addHelper.startLabel')}</Text>
        <View style={styles.chips}>
          {(Object.keys(START_LABELS) as StartChoice[]).map((c) => (
            <Chip key={c} label={t(START_LABELS[c])} selected={start === c} onPress={() => setStart(c)} />
          ))}
        </View>
      </View>
    </Screen>
  );
}
