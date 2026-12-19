import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AgreementSummary } from '@/components/shared/AgreementSummary';
import { AppHeader, Button, ConfirmSheet, LoadError, Loading, Screen, Text } from '@/components/ui';
import { useRespondAgreement } from '@/features/agreements/api';
import { TermsChange } from '@/features/agreements/TermsChange';
import { useTimeline } from '@/features/agreements/useTimeline';
import { useEmployment } from '@/features/employment/api';
import { formatDay } from '@/features/employment/format';
import { errorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

/** The helper reviews proposed new terms: what changes, from when, and the full new terms. */
export default function ReviewTerms() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const employment = useEmployment(employmentId);
  const { timeline, isPending } = useTimeline(employmentId);
  const respond = useRespondAgreement();
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [error, setError] = useState<string>();

  if (employment.isPending || isPending) return <Loading />;
  const e = employment.data;
  const pending = timeline?.pending;
  const current = timeline?.current;
  if (!e || !pending || !current) {
    return (
      <LoadError
        message={t('errors.agreement_not_pending')}
        retryLabel={t('common.back')}
        onRetry={() => router.back()}
      />
    );
  }
  const name = e.counterpartName || e.householdName;

  const answer = (accept: boolean) => {
    setError(undefined);
    respond.mutate(
      { agreementId: pending.id, accept },
      {
        onSuccess: () => {
          setConfirmDecline(false);
          router.back();
        },
        onError: (err) => {
          setConfirmDecline(false);
          setError(errorMessage(t, err));
        },
      },
    );
  };

  return (
    <Screen
      footer={
        <>
          {error ? (
            <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button
            label={t('agreementChange.accept')}
            loading={respond.isPending && !confirmDecline}
            onPress={() => answer(true)}
          />
          <Button
            label={t('agreementChange.decline')}
            variant="tertiary"
            disabled={respond.isPending}
            onPress={() => setConfirmDecline(true)}
          />
        </>
      }
    >
      <AppHeader
        title={t('agreementChange.reviewTitle', { name })}
        context={e.householdName}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Text variant="body" muted>
        {t('agreementChange.reviewBody', { date: formatDay(pending.effectiveFrom) })}
      </Text>
      <TermsChange before={current} after={pending} effectiveFrom={pending.effectiveFrom} />
      <AgreementSummary
        terms={{
          workType: e.workType,
          workTypeOther: e.workTypeOther,
          monthlySalaryPaise: pending.monthlySalaryPaise,
          weeklyOffDays: pending.weeklyOffDays,
          startDate: e.startDate,
          paymentDueDay: pending.paymentDueDay,
        }}
        showRules
      />
      <ConfirmSheet
        visible={confirmDecline}
        title={t('agreementChange.declineTitle')}
        body={t('agreementChange.declineBody', { name })}
        confirmLabel={t('agreementChange.decline')}
        cancelLabel={t('common.back')}
        destructive
        loading={respond.isPending}
        onCancel={() => setConfirmDecline(false)}
        onConfirm={() => answer(false)}
      />
    </Screen>
  );
}
