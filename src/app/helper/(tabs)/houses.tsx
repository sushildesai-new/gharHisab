import { House } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader, Card, EmptyState, LoadError, Loading } from '@/components/ui';
import { useProfile } from '@/features/auth/api';
import { useEmploymentsAs } from '@/features/employment/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { formatPhone } from '@/lib/phone';
import { colors, sizes, space } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function HousesTab() {
  const { t } = useTranslation();
  const profile = useProfile().data;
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
          <EmptyState
            icon={House}
            title={t('helperHome.noHousesTitle')}
            body={t('helperHome.noHousesBody', { phone: profile ? formatPhone(profile.phone) : '' })}
          />
        ) : (
          <Card style={styles.list}>
            {items.map((e) => (
              <EmploymentRow key={e.employmentId} employment={e} />
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl },
  list: { gap: 0, paddingVertical: space.xs },
});
