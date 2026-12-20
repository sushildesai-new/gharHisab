import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { AgreementSummary } from '@/components/shared/AgreementSummary';
import {
  AppHeader,
  Button,
  Card,
  ConfirmSheet,
  LoadError,
  Loading,
  Screen,
  StatusPill,
  Text,
} from '@/components/ui';
import { useWithdrawAgreement } from '@/features/agreements/api';
import { AgreementSection } from '@/features/agreements/AgreementSection';
import { AttendanceCard } from '@/features/attendance/AttendanceCard';
import { LeaveSection } from '@/features/attendance/LeaveSection';
import { SalaryCard } from '@/features/salary/SalaryCard';
import { useTimeline } from '@/features/agreements/useTimeline';
import { useCancelInvitation, useEmployment } from '@/features/employment/api';
import { formatDay, workTypeLabel } from '@/features/employment/format';
import { InviteShareButton } from '@/features/employment/InviteShare';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { todayIST } from '@/lib/today';

/** One helper, from the owner's side: this month, leave and the agreed terms. Salary arrives in P4. */
export default function OwnerHelperDetail() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const { data: e, isPending, isError, refetch } = useEmployment(employmentId);
  const timelineQuery = useTimeline(employmentId);
  const { timeline } = timelineQuery;
  useRefreshOnFocus(refetch, timelineQuery.refetch);
  const cancel = useCancelInvitation();
  const withdraw = useWithdrawAgreement();
  const [confirm, setConfirm] = useState<'cancelInvite' | 'withdraw' | null>(null);

  if (isPending) return <Loading />;
  if (isError || !e) {
    return <LoadError message={t('errors.not_found')} retryLabel={t('common.retry')} onRetry={refetch} />;
  }

  const back = () => (router.canGoBack() ? router.back() : router.replace('/owner'));
  const invited = e.status === 'invited';
  const active = e.status === 'active';
  const onError = (err: unknown) => {
    setConfirm(null);
    Alert.alert(errorMessage(t, err));
  };

  return (
    <Screen
      footer={
        invited ? (
          <>
            <InviteShareButton name={e.counterpartName} phone={e.helperPhone ?? ''} variant="primary" />
            <Button
              label={t('employment.cancelInvite')}
              variant="tertiary"
              onPress={() => setConfirm('cancelInvite')}
            />
          </>
        ) : active && timeline && !timeline.pending ? (
          <Button
            label={t('agreementChange.changeTerms')}
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/owner/helper/[employmentId]/change-terms',
                params: { employmentId: e.employmentId },
              })
            }
          />
        ) : undefined
      }
    >
      <AppHeader
        title={e.counterpartName}
        context={workTypeLabel(t, e.workType, e.workTypeOther)}
        onBack={back}
        backLabel={t('common.back')}
      />

      {invited ? (
        <>
          <Card>
            <StatusPill kind="pending" label={t('employment.invited')} />
            <Text variant="subtitle">{t('employment.waitingForHelper', { name: e.counterpartName })}</Text>
            <Text variant="body" muted>
              {t('employment.waitingBody', {
                name: e.counterpartName,
                phone: formatPhone(e.helperPhone ?? ''),
              })}
            </Text>
          </Card>
          {e.monthlySalaryPaise !== null && e.paymentDueDay !== null ? (
            <AgreementSummary
              terms={{
                workType: e.workType,
                workTypeOther: e.workTypeOther,
                monthlySalaryPaise: e.monthlySalaryPaise,
                weeklyOffDays: e.weeklyOffDays,
                startDate: e.startDate,
                paymentDueDay: e.paymentDueDay,
              }}
            />
          ) : null}
        </>
      ) : (
        <>
          <Text variant="body" muted>
            {t('employment.since', { date: formatDay(e.startDate) })} · {formatPhone(e.helperPhone ?? '')}
          </Text>
          <SalaryCard employment={e} />
          <AttendanceCard employment={e} />
          <LeaveSection employment={e} today={todayIST()} />
          {timeline ? (
            <AgreementSection
              employment={e}
              timeline={timeline}
              historyHref={{
                pathname: '/owner/helper/[employmentId]/history',
                params: { employmentId: e.employmentId },
              }}
              pendingAction={{
                label: t('agreementChange.withdraw'),
                variant: 'tertiary',
                onPress: () => setConfirm('withdraw'),
              }}
            />
          ) : null}
        </>
      )}
      {active ? (
        <Button
          label={t('endJob.entryOwner')}
          variant="tertiary"
          onPress={() =>
            router.push({
              pathname: '/owner/helper/[employmentId]/end',
              params: { employmentId: e.employmentId },
            })
          }
        />
      ) : e.status === 'ended' && e.endDate ? (
        <Text variant="body" muted>
          {t('endJob.endedOn', { date: formatDay(e.endDate) })}
        </Text>
      ) : null}

      <ConfirmSheet
        visible={confirm === 'cancelInvite'}
        title={t('employment.cancelInviteTitle', { name: e.counterpartName })}
        body={t('employment.cancelInviteBody')}
        confirmLabel={t('employment.cancelInvite')}
        cancelLabel={t('common.back')}
        destructive
        loading={cancel.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() =>
          cancel.mutate(e.employmentId, {
            onSuccess: () => {
              setConfirm(null);
              router.replace('/owner');
            },
            onError,
          })
        }
      />
      <ConfirmSheet
        visible={confirm === 'withdraw'}
        title={t('agreementChange.withdrawTitle')}
        body={t('agreementChange.withdrawBody')}
        confirmLabel={t('agreementChange.withdraw')}
        cancelLabel={t('common.back')}
        destructive
        loading={withdraw.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() =>
          timeline?.pending &&
          withdraw.mutate(timeline.pending.id, { onSuccess: () => setConfirm(null), onError })
        }
      />
    </Screen>
  );
}
