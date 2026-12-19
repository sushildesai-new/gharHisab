import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AgreementSummary } from '@/components/shared/AgreementSummary';
import { AppHeader, LoadError, Loading, Screen, Text } from '@/components/ui';
import { useEmployment } from '@/features/employment/api';
import { formatDay, workTypeLabel } from '@/features/employment/format';

/** One house, from the helper's side. P1: agreement. Attendance, leave and earnings arrive in P3/P4. */
export default function HelperHouseDetail() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const { data: e, isPending, isError, refetch } = useEmployment(employmentId);

  if (isPending) return <Loading />;
  if (isError || !e) {
    return <LoadError message={t('errors.not_found')} retryLabel={t('common.retry')} onRetry={refetch} />;
  }

  return (
    <Screen>
      <AppHeader
        title={e.counterpartName || e.householdName}
        context={`${e.householdName} · ${workTypeLabel(t, e.workType, e.workTypeOther)}`}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/helper'))}
        backLabel={t('common.back')}
      />
      <Text variant="body" muted>
        {t('employment.since', { date: formatDay(e.startDate) })}
      </Text>
      {e.monthlySalaryPaise !== null && e.paymentDueDay !== null ? (
        <>
          <Text variant="subtitle">{t('agreement.title')}</Text>
          <AgreementSummary
            terms={{
              workType: e.workType,
              workTypeOther: e.workTypeOther,
              monthlySalaryPaise: e.monthlySalaryPaise,
              weeklyOffDays: e.weeklyOffDays,
              startDate: e.startDate,
              paymentDueDay: e.paymentDueDay,
            }}
            showRules
          />
        </>
      ) : null}
    </Screen>
  );
}
