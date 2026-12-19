import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppHeader, LoadError, Loading, Screen } from '@/components/ui';
import { useEmployment } from '@/features/employment/api';

import { AgreementHistory } from './AgreementHistory';
import { useTimeline } from './useTimeline';

/** Agreement history for one employment. Used by both the owner and helper routes. */
export function AgreementHistoryScreen() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const employment = useEmployment(employmentId);
  const { timeline, isPending, isError, refetch } = useTimeline(employmentId);

  if (isPending || employment.isPending) return <Loading />;
  if (isError || !timeline) {
    return <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={refetch} />;
  }
  const e = employment.data;
  return (
    <Screen>
      <AppHeader
        title={t('agreementChange.history')}
        context={e ? e.counterpartName || e.householdName : undefined}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <AgreementHistory timeline={timeline} />
    </Screen>
  );
}
