import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { router } from 'expo-router';
import { FileText } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyHousesArt } from '@/components/art';
import { Appear } from '@/components/motion';
import { AppHeader, Card, EmptyState, ListRow, LoadError, Loading, Text } from '@/components/ui';
import { GardenTeaser } from '@/features/garden/GardenTeaser';
import { greeting } from '@/features/shell/greeting';
import { usePendingChangesForHelper } from '@/features/agreements/api';
import { useProfile } from '@/features/auth/api';
import { totalOn, useEmploymentsAs } from '@/features/employment/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { MonthTotalsCard } from '@/features/salary/MonthTotalsCard';
import { JoinCodeCard } from '@/features/invitations/JoinCodeCard';
import { firstOfNextMonth, todayIST } from '@/lib/today';
import { colors, sizes, space } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function HelperHome() {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const houses = useEmploymentsAs('helper');
  const changes = usePendingChangesForHelper();
  const queryClient = useQueryClient();
  useRefreshOnFocus(houses.refetch, changes.refetch, () =>
    queryClient.invalidateQueries({ queryKey: ['salary'] }),
  );

  if (houses.isPending) return <Loading />;
  if (houses.isError) {
    return <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={houses.refetch} />;
  }

  const active = (houses.data ?? []).filter((e) => e.status === 'active');
  const agreedTotal = active.reduce((sum, e) => sum + (e.monthlySalaryPaise ?? 0), 0);
  const nextMonth = firstOfNextMonth(todayIST());
  const nextTotal = totalOn(active, nextMonth);
  const refreshing = houses.isRefetching;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              houses.refetch();
              changes.refetch();
            }}
          />
        }
      >
        <Appear>
          <AppHeader title={greeting(t, profile?.full_name)} context={format(new Date(), 'EEEE, d MMMM')} />
        </Appear>

        {(changes.data ?? []).map((c) => {
          const house = active.find((e) => e.employmentId === c.employmentId);
          if (!house) return null;
          return (
            <Card key={c.id} variant="highlight" style={styles.banner}>
              <ListRow
                leading={<FileText size={22} strokeWidth={1.75} color={colors.primary} />}
                title={t('agreementChange.pendingBanner', {
                  name: house.counterpartName || house.householdName,
                })}
                subtitle={t('agreementChange.review')}
                onPress={() =>
                  router.push({
                    pathname: '/helper/house/[employmentId]/review-terms',
                    params: { employmentId: c.employmentId },
                  })
                }
              />
            </Card>
          );
        })}

        {active.length > 0 ? (
          <>
            <Appear index={1}>
              <MonthTotalsCard
                role="helper"
                month={todayIST().slice(0, 7)}
                agreedTotal={agreedTotal}
                nextTotal={nextTotal}
                nextMonth={nextMonth}
              />
            </Appear>
            <Appear index={2} style={styles.section}>
              <Text variant="subtitle">{t('helperHome.yourHouses')}</Text>
              <Card style={styles.list}>
                {active.map((e) => (
                  <EmploymentRow key={e.employmentId} employment={e} />
                ))}
              </Card>
            </Appear>
            <Appear index={3}>
              <GardenTeaser />
            </Appear>
            <Appear index={4}>
              <JoinCodeCard prominent={false} />
            </Appear>
          </>
        ) : (
          <>
            <Card>
              <EmptyState art={<EmptyHousesArt />} title={t('helperHome.noHousesTitle')} body={t('helperHome.noHousesBody')} />
            </Card>
            <Appear index={1}>
              <JoinCodeCard prominent />
            </Appear>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl, paddingBottom: space.xxxl },
  section: { gap: space.md },
  list: { gap: 0, paddingVertical: space.xs, paddingHorizontal: space.md },
  banner: { paddingVertical: space.xs },
});
