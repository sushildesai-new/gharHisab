import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { AgreementSummary } from '@/components/shared/AgreementSummary';
import { AppHeader, Button, ConfirmSheet, LoadError, Loading, Screen, Text } from '@/components/ui';
import { usePendingInvitations, useRespondInvitation } from '@/features/invitations/api';
import { errorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

/** The helper reviews the owner's proposed terms and accepts or declines. */
export default function InvitationReview() {
  const { t } = useTranslation();
  const { invitationId } = useLocalSearchParams<{ invitationId: string }>();
  const query = usePendingInvitations();
  const respond = useRespondInvitation();
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [error, setError] = useState<string>();

  if (query.isPending) return <Loading />;
  const inv = query.data?.find((i) => i.invitationId === invitationId);
  if (query.isError || !inv) {
    return (
      <LoadError
        message={t('errors.invitation_not_found')}
        retryLabel={t('common.back')}
        onRetry={() => router.replace('/helper')}
      />
    );
  }

  const name = inv.ownerName || inv.householdName;
  const answer = (accept: boolean) => {
    setError(undefined);
    respond.mutate(
      { invitationId: inv.invitationId, accept },
      {
        onSuccess: () => {
          setConfirmDecline(false);
          if (accept) Alert.alert(t('invitation.accepted', { name }));
          router.replace('/helper');
        },
        onError: (e) => {
          setConfirmDecline(false);
          setError(errorMessage(t, e));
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
            label={t('invitation.accept')}
            loading={respond.isPending && !confirmDecline}
            onPress={() => answer(true)}
          />
          <Button
            label={t('invitation.decline')}
            variant="tertiary"
            disabled={respond.isPending}
            onPress={() => setConfirmDecline(true)}
          />
        </>
      }
    >
      <AppHeader
        title={t('invitation.title', { name })}
        context={inv.householdName}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <AgreementSummary
        terms={{
          workType: inv.workType,
          workTypeOther: inv.workTypeOther,
          monthlySalaryPaise: inv.monthlySalaryPaise,
          weeklyOffDays: inv.weeklyOffDays,
          startDate: inv.startDate,
          paymentDueDay: inv.paymentDueDay,
        }}
        showRules
      />
      <ConfirmSheet
        visible={confirmDecline}
        title={t('invitation.declineTitle')}
        body={t('invitation.declineBody', { name })}
        confirmLabel={t('invitation.decline')}
        cancelLabel={t('common.back')}
        destructive
        loading={respond.isPending}
        onCancel={() => setConfirmDecline(false)}
        onConfirm={() => answer(false)}
      />
    </Screen>
  );
}
