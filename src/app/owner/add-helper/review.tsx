import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AgreementSummary } from '@/components/shared/AgreementSummary';
import { AppHeader, Button, Screen, Text } from '@/components/ui';
import { useCreateEmployment } from '@/features/employment/api';
import { isCompleteDraft, useAddHelperDraft } from '@/features/employment/draft';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { colors } from '@/theme/tokens';

/** Add helper, step 3 of 3: check the terms and send the invitation. */
export default function AddHelperReview() {
  const { t } = useTranslation();
  const draft = useAddHelperDraft((s) => s.draft);
  const create = useCreateEmployment();
  const [error, setError] = useState<string>();

  if (!isCompleteDraft(draft)) return <Redirect href="/owner/add-helper" />;

  const send = () => {
    setError(undefined);
    create.mutate(draft, {
      onSuccess: (data) =>
        router.replace({ pathname: '/owner/add-helper/sent', params: { employmentId: data.employment_id } }),
      onError: (e) => setError(errorMessage(t, e)),
    });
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
          <Button label={t('addHelper.send')} loading={create.isPending} onPress={send} />
        </>
      }
    >
      <AppHeader
        title={t('addHelper.reviewTitle')}
        context={t('addHelper.step', { current: 3, total: 3 })}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Text variant="subtitle">
        {draft.helperPhone ? `${draft.helperName} · ${formatPhone(draft.helperPhone)}` : draft.helperName}
      </Text>
      <Text variant="body" muted>
        {t('addHelper.reviewBody', { name: draft.helperName })}
      </Text>
      <AgreementSummary
        terms={{
          workType: draft.workType,
          workTypeOther: draft.workTypeOther || null,
          monthlySalaryPaise: draft.monthlySalaryPaise,
          weeklyOffDays: draft.weeklyOffDays,
          startDate: draft.startDate,
          paymentDueDay: draft.paymentDueDay,
        }}
        showRules
      />
    </Screen>
  );
}
