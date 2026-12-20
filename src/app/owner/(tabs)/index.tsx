import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { router } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyHelpersArt } from '@/components/art';
import { Appear } from '@/components/motion';
import { AppHeader, Button, Card, EmptyState, LoadError, Loading, Text } from '@/components/ui';
import { GardenTeaser } from '@/features/garden/GardenTeaser';
import { greeting } from '@/features/shell/greeting';
import { useProfile } from '@/features/auth/api';
import { totalOn, useEmploymentsAs } from '@/features/employment/api';
import { useOwnerTodo } from '@/features/attendance/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { MonthTotalsCard } from '@/features/salary/MonthTotalsCard';
import { firstOfNextMonth, todayIST } from '@/lib/today';
import { colors, sizes, space } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function OwnerHome() {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const query = useEmploymentsAs('owner');
  const todo = useOwnerTodo();
  const queryClient = useQueryClient();
  useRefreshOnFocus(query.refetch, todo.refetch, () =>
    queryClient.invalidateQueries({ queryKey: ['salary'] }),
  );

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={query.refetch} />
    );
  }

  const employments = query.data ?? [];
  const live = employments.filter((e) => e.status !== 'ended');
  const agreedTotal = live
    .filter((e) => e.status === 'active')
    .reduce((sum, e) => sum + (e.monthlySalaryPaise ?? 0), 0);
  const addHelper = () => router.push('/owner/add-helper');
  const nextMonth = firstOfNextMonth(todayIST());
  const nextTotal = totalOn(employments, nextMonth);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        <Appear>
          <AppHeader title={greeting(t, profile?.full_name)} context={format(new Date(), 'EEEE, d MMMM')} />
        </Appear>

        {live.length === 0 ? (
          <Card>
            <EmptyState
              art={<EmptyHelpersArt />}
              title={t('empty.noHelpersTitle')}
              body={t('empty.noHelpersBody')}
              actionLabel={t('ownerHome.addHelper')}
              onAction={addHelper}
            />
          </Card>
        ) : (
          <>
            <Appear index={1}>
              <MonthTotalsCard
                role="owner"
                month={todayIST().slice(0, 7)}
                agreedTotal={agreedTotal}
                nextTotal={nextTotal}
                nextMonth={nextMonth}
              />
            </Appear>

            <Appear index={2} style={styles.section}>
              <Text variant="subtitle">{t('ownerHome.yourHelpers')}</Text>
              <Card style={styles.list}>
                {live.map((e) => (
                  <EmploymentRow
                    key={e.employmentId}
                    employment={e}
                    waiting={
                      (todo.data?.leave[e.employmentId] ?? 0) + (todo.data?.concerns[e.employmentId] ?? 0)
                    }
                  />
                ))}
              </Card>
            </Appear>
            <Appear index={3}>
              <Button label={t('ownerHome.addHelper')} icon={UserPlus} variant="secondary" onPress={addHelper} />
            </Appear>
            <Appear index={4}>
              <GardenTeaser />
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
});
