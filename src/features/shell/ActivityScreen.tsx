import { formatDistanceToNow, parseISO } from 'date-fns';
import { Bell } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader, Button, Card, EmptyState, LoadError, Loading, Text } from '@/components/ui';
import { notificationText, useMarkAllRead, useNotifications } from '@/features/notifications/api';
import { colors, sizes, space } from '@/theme/tokens';

/** The in-app notification centre: the source of truth for what happened (plan-v1 §14). */
export function ActivityScreen() {
  const { t } = useTranslation();
  const query = useNotifications();
  const markAll = useMarkAllRead();

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={query.refetch} />
    );
  }

  const items = query.data;
  const hasUnread = items.some((n) => !n.read_at);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        <AppHeader title={t('activity.title')} />
        {items.length === 0 ? (
          <EmptyState icon={Bell} title={t('activity.emptyTitle')} body={t('activity.emptyBody')} />
        ) : (
          <Card style={styles.list}>
            {items.map((n, i) => (
              <View key={n.id} style={[styles.item, i > 0 && styles.divider]}>
                {!n.read_at ? (
                  <View style={styles.dot} accessibilityLabel="Unread" />
                ) : (
                  <View style={styles.dotSpace} />
                )}
                <View style={styles.flex}>
                  <Text variant="body" style={!n.read_at && styles.unread}>
                    {notificationText(t, n)}
                  </Text>
                  <Text variant="caption" muted>
                    {formatDistanceToNow(parseISO(n.created_at), { addSuffix: true })}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}
        {hasUnread ? (
          <Button
            label={t('activity.markAllRead')}
            variant="tertiary"
            loading={markAll.isPending}
            onPress={() => markAll.mutate()}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl },
  list: { gap: 0, paddingVertical: space.xs },
  item: { flexDirection: 'row', gap: space.md, paddingVertical: space.md, alignItems: 'flex-start' },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 8 },
  dotSpace: { width: 8 },
  flex: { flex: 1, gap: 2 },
  unread: { fontFamily: 'NotoSans_500Medium' },
});
