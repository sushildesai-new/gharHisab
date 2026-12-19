import { formatDistanceToNow, parseISO } from 'date-fns';
import { router } from 'expo-router';
import { Bell, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader, Button, Card, EmptyState, LoadError, Loading, Text } from '@/components/ui';
import {
  notificationText,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  type AppNotification,
} from '@/features/notifications/api';
import { notificationTarget } from '@/features/notifications/target';
import { colors, sizes, space } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

/** The in-app notification centre: the source of truth for what happened (plan-v1 §14). */
export function ActivityScreen({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const query = useNotifications();
  const markAll = useMarkAllRead();
  const markRead = useMarkRead();
  useRefreshOnFocus(query.refetch);

  const open = (n: AppNotification) => {
    if (!n.read_at) markRead.mutate(n.id);
    const target = notificationTarget(n, role);
    if (target) router.push(target);
  };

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
            {items.map((n, i) => {
              const tappable = !!notificationTarget(n, role);
              return (
                <Pressable
                  key={n.id}
                  accessibilityRole={tappable ? 'button' : undefined}
                  disabled={!tappable}
                  onPress={() => open(n)}
                  style={({ pressed }) => [styles.item, i > 0 && styles.divider, pressed && styles.pressed]}
                >
                  {!n.read_at ? (
                    <View style={styles.dot} accessibilityLabel={t('activity.unread')} />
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
                  {tappable ? (
                    <ChevronRight size={20} color={colors.textMuted} style={styles.chevron} />
                  ) : null}
                </Pressable>
              );
            })}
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
  pressed: { opacity: 0.6 },
  chevron: { alignSelf: 'center' },
});
