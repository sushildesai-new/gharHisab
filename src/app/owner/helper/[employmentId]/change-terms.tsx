import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppHeader, Button, Chip, ConfirmSheet, LoadError, Loading, Screen, Text } from '@/components/ui';
import { changedFields } from '@/domain/agreements';
import type { ISODate } from '@/domain/dates';
import { useProposeAgreement } from '@/features/agreements/api';
import { TermsChange } from '@/features/agreements/TermsChange';
import {
  TermsFields,
  termsFieldStyles as styles,
  termsToForm,
  validateTerms,
  type TermsErrors,
  type TermsFormValues,
  type ValidTerms,
} from '@/features/agreements/TermsFields';
import { useTimeline } from '@/features/agreements/useTimeline';
import { useEmployment } from '@/features/employment/api';
import { formatDay } from '@/features/employment/format';
import { errorMessage } from '@/lib/errors';
import { firstOfNextMonth, todayIST } from '@/lib/today';
import { colors } from '@/theme/tokens';

type EffectiveChoice = 'today' | 'nextMonth';

/** Owner proposes new terms. They apply only once the helper accepts (rule D6). */
export default function ChangeTerms() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const employment = useEmployment(employmentId);
  const { timeline, isPending } = useTimeline(employmentId);

  if (employment.isPending || isPending) return <Loading />;
  const e = employment.data;
  if (!e || !timeline?.current) {
    return (
      <LoadError
        message={t('errors.not_found')}
        retryLabel={t('common.back')}
        onRetry={() => router.back()}
      />
    );
  }
  return (
    <ChangeTermsForm
      employmentId={e.employmentId}
      name={e.counterpartName}
      current={timeline.current}
      startDate={e.startDate}
    />
  );
}

function ChangeTermsForm({
  employmentId,
  name,
  current,
  startDate,
}: {
  employmentId: string;
  name: string;
  current: ValidTerms;
  startDate: ISODate;
}) {
  const { t } = useTranslation();
  const propose = useProposeAgreement();
  const [values, setValues] = useState<TermsFormValues>(termsToForm(current));
  const [errors, setErrors] = useState<TermsErrors>({});
  const [choice, setChoice] = useState<EffectiveChoice>('nextMonth');
  const [pending, setPending] = useState<ValidTerms | null>(null);
  const [formError, setFormError] = useState<string>();

  const today = todayIST();
  // Never before the employment starts.
  const effectiveFor = (c: EffectiveChoice): ISODate => {
    const d = c === 'today' ? today : firstOfNextMonth(today);
    return d < startDate ? startDate : d;
  };
  const effectiveFrom = effectiveFor(choice);

  // Live preview of what will change, once the form is valid and differs from today's terms.
  const live = validateTerms(t, values).terms;
  const preview = live && changedFields(current, live).length > 0 ? live : null;

  const review = () => {
    setFormError(undefined);
    const result = validateTerms(t, values);
    setErrors(result.errors ?? {});
    if (!result.terms) return;
    if (changedFields(current, result.terms).length === 0) {
      setFormError(t('agreementChange.nothingChanged'));
      return;
    }
    setPending(result.terms);
  };

  const send = () => {
    if (!pending) return;
    propose.mutate(
      { employmentId, ...pending, effectiveFrom },
      {
        onSuccess: () => {
          setPending(null);
          router.back();
        },
        onError: (err) => {
          setPending(null);
          setFormError(errorMessage(t, err));
        },
      },
    );
  };

  return (
    <Screen
      footer={
        <>
          {formError ? (
            <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
              {formError}
            </Text>
          ) : null}
          <Button label={t('agreementChange.send', { name })} onPress={review} />
        </>
      }
    >
      <AppHeader
        title={t('agreementChange.changeTitle')}
        context={name}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Text variant="body" muted>
        {t('agreementChange.changeBody', { name })}
      </Text>
      <TermsFields values={values} errors={errors} onChange={setValues} />
      <View style={styles.group}>
        <Text variant="label">{t('agreementChange.effectiveLabel')}</Text>
        <View style={styles.chips}>
          <Chip
            label={`${t('agreementChange.effectiveToday')} · ${formatDay(effectiveFor('today'))}`}
            selected={choice === 'today'}
            onPress={() => setChoice('today')}
          />
          <Chip
            label={`${t('agreementChange.effectiveNextMonth')} · ${formatDay(effectiveFor('nextMonth'))}`}
            selected={choice === 'nextMonth'}
            onPress={() => setChoice('nextMonth')}
          />
        </View>
      </View>

      {preview ? <TermsChange before={current} after={preview} effectiveFrom={effectiveFrom} /> : null}

      <ConfirmSheet
        visible={!!pending}
        title={t('agreementChange.confirmTitle', { name })}
        body={t('agreementChange.confirmBody', { name, date: formatDay(effectiveFrom) })}
        confirmLabel={t('agreementChange.send', { name })}
        cancelLabel={t('common.back')}
        loading={propose.isPending}
        onCancel={() => setPending(null)}
        onConfirm={send}
      />
    </Screen>
  );
}
