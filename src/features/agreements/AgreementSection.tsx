import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AgreementSummary } from '@/components/shared/AgreementSummary';
import { Button, Card, StatusPill, Text } from '@/components/ui';
import type { AgreementTimeline } from '@/domain/agreements';
import type { MyEmployment } from '@/features/employment/api';
import { space } from '@/theme/tokens';

import { TermsChange } from './TermsChange';

/**
 * The agreement part of an employment page, for both sides: the terms in force, any agreed
 * upcoming change, and any change still waiting for the helper.
 */
export function AgreementSection({
  employment: e,
  timeline,
  historyHref,
  pendingAction,
}: {
  employment: MyEmployment;
  timeline: AgreementTimeline;
  historyHref: Href;
  /** Owner: "Withdraw"; helper: "Review new terms". */
  pendingAction?: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'tertiary' };
}) {
  const { t } = useTranslation();
  const current = timeline.current;
  if (!current) return null;

  return (
    <View style={styles.wrap}>
      <Text variant="subtitle">{t('agreement.title')}</Text>

      {timeline.pending ? (
        <Card>
          <StatusPill kind="pending" label={t('agreementChange.status.waiting')} />
          {e.myRole === 'owner' ? (
            <Text variant="body">{t('agreementChange.waitingTitle', { name: e.counterpartName })}</Text>
          ) : (
            <Text variant="body">{t('agreementChange.pendingBanner', { name: e.counterpartName })}</Text>
          )}
          <TermsChange
            before={current}
            after={timeline.pending}
            effectiveFrom={timeline.pending.effectiveFrom}
          />
          {pendingAction ? (
            <Button
              label={pendingAction.label}
              variant={pendingAction.variant ?? 'secondary'}
              onPress={pendingAction.onPress}
            />
          ) : null}
        </Card>
      ) : null}

      {timeline.upcoming.map((u) => (
        <View key={u.id} style={styles.wrap}>
          <StatusPill kind="leave" label={t('agreementChange.upcomingTitle')} />
          <TermsChange before={current} after={u} effectiveFrom={u.effectiveFrom} />
        </View>
      ))}

      <AgreementSummary
        terms={{
          workType: e.workType,
          workTypeOther: e.workTypeOther,
          monthlySalaryPaise: current.monthlySalaryPaise,
          weeklyOffDays: current.weeklyOffDays,
          startDate: e.startDate,
          paymentDueDay: current.paymentDueDay,
        }}
        showRules={e.myRole === 'helper'}
      />
      {timeline.history.length > 1 ? (
        <Button
          label={t('agreementChange.history')}
          variant="tertiary"
          onPress={() => router.push(historyHref)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: space.md } });
