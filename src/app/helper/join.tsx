import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { celebrate } from '@/components/motion';
import { AgreementSummary } from '@/components/shared/AgreementSummary';
import { AppHeader, Button, ConfirmSheet, Screen, Text } from '@/components/ui';
import {
  cleanInviteCode,
  findInvitation,
  INVITE_CODE_LENGTH,
  useRespondInvitation,
  type FoundInvitation,
} from '@/features/invitations/api';
import { CodeBoxes } from '@/features/invitations/CodeTiles';
import { errorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

/**
 * The helper types the invite code an employer gave them (or opens a shared link with ?code=),
 * sees the proposed terms, and accepts or declines.
 */
export default function JoinScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(cleanInviteCode(params.code ?? '').slice(0, INVITE_CODE_LENGTH));
  const [found, setFound] = useState<FoundInvitation | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string>();
  const [confirmDecline, setConfirmDecline] = useState(false);
  const respond = useRespondInvitation();

  const check = async () => {
    if (checking) return;
    if (code.length !== INVITE_CODE_LENGTH) {
      setError(t('join.codeInvalid'));
      return;
    }
    setError(undefined);
    setChecking(true);
    try {
      const inv = await findInvitation(code);
      if (inv) setFound(inv);
      else setError(t('join.notFound'));
    } catch (e) {
      setError(errorMessage(t, e));
    } finally {
      setChecking(false);
    }
  };

  if (!found) {
    return (
      <Screen footer={<Button label={t('join.check')} loading={checking} onPress={check} />}>
        <AppHeader title={t('join.title')} onBack={() => router.back()} backLabel={t('common.back')} />
        <Text variant="body" muted>
          {t('join.body')}
        </Text>
        <CodeBoxes
          label={t('join.codeLabel')}
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(undefined);
          }}
          onSubmit={check}
          autoFocus={!params.code}
          error={!!error}
        />
        {error ? (
          <Text variant="body" color={colors.danger} align="center" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </Screen>
    );
  }

  const name = found.ownerName || found.householdName;
  const answer = (accept: boolean) => {
    setError(undefined);
    respond.mutate(
      { code, accept },
      {
        onSuccess: () => {
          setConfirmDecline(false);
          if (accept) celebrate({ title: t('celebrate.joined'), body: t('invitation.accepted', { name }), petals: true });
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
        context={found.householdName}
        onBack={() => setFound(null)}
        backLabel={t('common.back')}
      />
      <AgreementSummary
        terms={{
          workType: found.workType,
          workTypeOther: found.workTypeOther,
          monthlySalaryPaise: found.monthlySalaryPaise,
          weeklyOffDays: found.weeklyOffDays,
          startDate: found.startDate,
          paymentDueDay: found.paymentDueDay,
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
