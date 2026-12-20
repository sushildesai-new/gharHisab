import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyHousesArt } from '@/components/art';
import { AppHeader, Card, EmptyState, LoadError, Loading } from '@/components/ui';
import { useEmploymentsAs } from '@/features/employment/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { JoinCodeCard } from '@/features/invitations/JoinCodeCard';
import { colors, sizes, space } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function HousesTab() {
  const { t } = useTranslation();
  const query = useEmploymentsAs('helper');
  useRefreshOnFocus(query.refetch);

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={query.refetch} />
    );
  }
  const items = query.data ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        <AppHeader title={t('tabs.houses')} />
        {items.length === 0 ? (
          <EmptyState art={<EmptyHousesArt />} title={t('helperHome.noHousesTitle')} body={t('helperHome.noHousesBody')} />
        ) : (
          <Card style={styles.list}>
            {items.map((e) => (
              <EmploymentRow key={e.employmentId} employment={e} />
            ))}
          </Card>
        )}
        <JoinCodeCard prominent={items.length === 0} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl },
  list: { gap: 0, paddingVertical: space.xs, paddingHorizontal: space.md },
});
