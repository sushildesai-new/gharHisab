import { formatDistanceToNow, parseISO } from 'date-fns';
import { router } from 'expo-router';
import {
  CalendarX,
  ChevronRight,
  FileText,
  IndianRupee,
  MessageCircle,
  Umbrella,
  UserPlus,
  type LucideIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyActivityArt } from '@/components/art';
import { Appear, PressableScale } from '@/components/motion';
import { AppHeader, Button, EmptyState, LoadError, Loading, Text } from '@/components/ui';
import {
  notificationText,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  type AppNotification,
} from '@/features/notifications/api';
import { notificationTarget } from '@/features/notifications/target';
import { colors, fonts, radius, sizes, space, tones, type Tone } from '@/theme/tokens';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

/** Icon and colour by kind of event, so the timeline is easy to scan. */
function lookFor(type: string): { icon: LucideIcon; tone: Tone } {
  if (/payment|bonus|settled|salary|employment_ended/.test(type)) return { icon: IndianRupee, tone: 'success' };
  if (/leave/.test(type)) return { icon: Umbrella, tone: 'primary' };
  if (/concern/.test(type)) return { icon: MessageCircle, tone: 'warning' };
  if (/absence|day_off/.test(type)) return { icon: CalendarX, tone: 'accent' };
  if (/invitation/.test(type)) return { icon: UserPlus, tone: 'primary' };
  return { icon: FileText, tone: 'warning' };
}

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
          <EmptyState art={<EmptyActivityArt />} title={t('activity.emptyTitle')} body={t('activity.emptyBody')} />
        ) : (
          <View>
            {items.map((n, i) => {
              const tappable = !!notificationTarget(n, role);
              const unread = !n.read_at;
              const { icon: Icon, tone } = lookFor(n.type);
              const last = i === items.length - 1;
              return (
                <Appear key={n.id} index={i}>
                  <PressableScale
                    accessibilityRole={tappable ? 'button' : undefined}
                    accessibilityLabel={unread ? `${t('activity.unread')}. ${notificationText(t, n)}` : undefined}
                    disabled={!tappable}
                    haptic={false}
                    scaleTo={0.98}
                    onPress={() => open(n)}
                    style={styles.item}
                  >
                    <View style={styles.rail}>
                      <View style={[styles.icon, { backgroundColor: tones[tone].bg }]}>
                        <Icon size={18} strokeWidth={2} color={tones[tone].fg} />
                      </View>
                      {!last ? <View style={styles.line} /> : null}
                    </View>
                    <View style={[styles.body, unread && styles.bodyUnread]}>
                      <View style={styles.flex}>
                        <Text variant="body" style={unread && styles.unread}>
                          {notificationText(t, n)}
                        </Text>
                        <Text variant="caption" muted>
                          {formatDistanceToNow(parseISO(n.created_at), { addSuffix: true })}
                        </Text>
                      </View>
                      {unread ? <View style={styles.dot} /> : null}
                      {tappable ? <ChevronRight size={18} color={colors.textMuted} /> : null}
                    </View>
                  </PressableScale>
                </Appear>
              );
            })}
          </View>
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
  content: { padding: sizes.screenPadding, gap: space.xl, paddingBottom: space.xxxl },
  item: { flexDirection: 'row', gap: space.md },
  rail: { alignItems: 'center', width: 36 },
  icon: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4, borderRadius: 1 },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    marginBottom: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bodyUnread: { backgroundColor: colors.highlightSoft, borderColor: '#F4D9A8' },
  flex: { flex: 1, gap: 2 },
  unread: { fontFamily: fonts.semibold },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.highlight },
});
