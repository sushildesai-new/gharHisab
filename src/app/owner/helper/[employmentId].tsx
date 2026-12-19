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
import { useCancelInvitation, useEmployment } from '@/features/employment/api';
import { formatDay, workTypeLabel } from '@/features/employment/format';
import { InviteShareButton } from '@/features/employment/InviteShare';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';

/** One helper, from the owner's side. P1: status and agreement. Attendance and salary arrive in P3/P4. */
export default function OwnerHelperDetail() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const { data: e, isPending, isError, refetch } = useEmployment(employmentId);
  const cancel = useCancelInvitation();
  const [confirm, setConfirm] = useState(false);

  if (isPending) return <Loading />;
  if (isError || !e) {
    return <LoadError message={t('errors.not_found')} retryLabel={t('common.retry')} onRetry={refetch} />;
  }

  const back = () => (router.canGoBack() ? router.back() : router.replace('/owner'));
  const invited = e.status === 'invited';

  return (
    <Screen
      footer={
        invited ? (
          <>
            <InviteShareButton name={e.counterpartName} phone={e.helperPhone ?? ''} variant="primary" />
            <Button
              label={t('employment.cancelInvite')}
              variant="tertiary"
              onPress={() => setConfirm(true)}
            />
          </>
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
      ) : (
        <Text variant="body" muted>
          {t('employment.since', { date: formatDay(e.startDate) })} · {formatPhone(e.helperPhone ?? '')}
        </Text>
      )}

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
          />
        </>
      ) : null}

      <ConfirmSheet
        visible={confirm}
        title={t('employment.cancelInviteTitle', { name: e.counterpartName })}
        body={t('employment.cancelInviteBody')}
        confirmLabel={t('employment.cancelInvite')}
        cancelLabel={t('common.back')}
        destructive
        loading={cancel.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() =>
          cancel.mutate(e.employmentId, {
            onSuccess: () => {
              setConfirm(false);
              router.replace('/owner');
            },
            onError: (err) => {
              setConfirm(false);
              Alert.alert(errorMessage(t, err));
            },
          })
        }
      />
    </Screen>
  );
}
