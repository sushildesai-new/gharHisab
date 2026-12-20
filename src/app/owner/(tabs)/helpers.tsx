import { router } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyHelpersArt } from '@/components/art';
import { AppHeader, Button, Card, EmptyState, LoadError, Loading } from '@/components/ui';
import { useEmploymentsAs } from '@/features/employment/api';
import { useOwnerTodo } from '@/features/attendance/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { colors, sizes, space } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function HelpersTab() {
  const { t } = useTranslation();
  const query = useEmploymentsAs('owner');
  const todo = useOwnerTodo();
  useRefreshOnFocus(query.refetch, todo.refetch);

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={query.refetch} />
    );
  }
  const items = query.data ?? [];
  const addHelper = () => router.push('/owner/add-helper');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        <AppHeader title={t('tabs.helpers')} />
        {items.length === 0 ? (
          <EmptyState
            art={<EmptyHelpersArt />}
            title={t('empty.noHelpersTitle')}
            body={t('empty.noHelpersBody')}
            actionLabel={t('ownerHome.addHelper')}
            onAction={addHelper}
          />
        ) : (
          <>
            <Card style={styles.list}>
              {items.map((e) => (
                <EmploymentRow
                  key={e.employmentId}
                  employment={e}
                  waiting={
                    (todo.data?.leave[e.employmentId] ?? 0) + (todo.data?.concerns[e.employmentId] ?? 0)
                  }
                />
              ))}
            </Card>
            <Button
              label={t('ownerHome.addHelper')}
              icon={UserPlus}
              variant="secondary"
              onPress={addHelper}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl },
  list: { gap: 0, paddingVertical: space.xs, paddingHorizontal: space.md },
});
