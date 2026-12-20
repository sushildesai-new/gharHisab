import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, LoadError, Loading, Screen, Text } from '@/components/ui';
import { AgreementSection } from '@/features/agreements/AgreementSection';
import { AttendanceCard } from '@/features/attendance/AttendanceCard';
import { LeaveSection } from '@/features/attendance/LeaveSection';
import { SalaryCard } from '@/features/salary/SalaryCard';
import { useTimeline } from '@/features/agreements/useTimeline';
import { useEmployment } from '@/features/employment/api';
import { formatDay, workTypeLabel } from '@/features/employment/format';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { todayIST } from '@/lib/today';

/** One house, from the helper's side: this month, leave and the agreed terms. Earnings arrive in P4. */
export default function HelperHouseDetail() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const { data: e, isPending, isError, refetch } = useEmployment(employmentId);
  const timelineQuery = useTimeline(employmentId);
  const { timeline } = timelineQuery;
  useRefreshOnFocus(refetch, timelineQuery.refetch);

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
      {e.status !== 'invited' ? (
        <>
          <SalaryCard employment={e} />
          <AttendanceCard employment={e} />
          <LeaveSection employment={e} today={todayIST()} />
        </>
      ) : null}
      {timeline ? (
        <AgreementSection
          employment={e}
          timeline={timeline}
          historyHref={{
            pathname: '/helper/house/[employmentId]/history',
            params: { employmentId: e.employmentId },
          }}
          pendingAction={{
            label: t('agreementChange.review'),
            variant: 'primary',
            onPress: () =>
              router.push({
                pathname: '/helper/house/[employmentId]/review-terms',
                params: { employmentId: e.employmentId },
              }),
          }}
        />
      ) : null}
      {e.status === 'active' ? (
        <Button
          label={t('endJob.entryHelper')}
          variant="tertiary"
          onPress={() =>
            router.push({
              pathname: '/helper/house/[employmentId]/end',
              params: { employmentId: e.employmentId },
            })
          }
        />
      ) : e.status === 'ended' && e.endDate ? (
        <Text variant="body" muted>
          {t('endJob.endedOn', { date: formatDay(e.endDate) })}
        </Text>
      ) : null}
    </Screen>
  );
}
