import { format, parseISO } from 'date-fns';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ListRow, StatusPill, Text } from '@/components/ui';
import { formatINR } from '@/lib/currency';
import { colors, radius } from '@/theme/tokens';

import type { MyEmployment } from './api';
import { workTypeLabel } from './format';

function Initial({ name }: { name: string }) {
  return (
    <View style={styles.avatar}>
      <Text variant="label" color={colors.primary}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </Text>
    </View>
  );
}

/** One helper (owner view) or one house (helper view) in a list. */
export function EmploymentRow({
  employment: e,
  waiting = 0,
}: {
  employment: MyEmployment;
  /** Leave requests and concerns waiting for my answer (owner view). */
  waiting?: number;
}) {
  const { t } = useTranslation();
  const work = workTypeLabel(t, e.workType, e.workTypeOther);
  const salary =
    e.monthlySalaryPaise !== null
      ? t('employment.perMonth', { amount: formatINR(e.monthlySalaryPaise, { hidePaiseIfWhole: true }) })
      : '';
  // An agreed change shows its new salary and date; otherwise say if new terms await an answer.
  const change =
    e.nextEffectiveFrom && e.nextMonthlySalaryPaise !== null
      ? t('employment.nextChange', {
          amount: formatINR(e.nextMonthlySalaryPaise, { hidePaiseIfWhole: true }),
          date: format(parseISO(e.nextEffectiveFrom), 'd MMM'),
        })
      : e.hasPendingChange
        ? t('employment.changeWaiting')
        : '';
  const title = e.myRole === 'owner' ? e.counterpartName : e.counterpartName || e.householdName;
  const href =
    e.myRole === 'owner'
      ? ({ pathname: '/owner/helper/[employmentId]', params: { employmentId: e.employmentId } } as const)
      : ({ pathname: '/helper/house/[employmentId]', params: { employmentId: e.employmentId } } as const);

  return (
    <ListRow
      leading={<Initial name={title} />}
      title={title}
      subtitle={[[work, salary].filter(Boolean).join(' · '), change].filter(Boolean).join('\n')}
      trailing={
        e.status === 'invited' ? (
          <StatusPill kind="pending" label={t('employment.invited')} />
        ) : waiting > 0 ? (
          <StatusPill kind="pending" label={t('employment.needsAnswer', { count: waiting })} />
        ) : e.status === 'ended' ? (
          <StatusPill kind="not_employed" label={t('employment.ended')} />
        ) : null
      }
      onPress={() => router.push(href)}
    />
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
