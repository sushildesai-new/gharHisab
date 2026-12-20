import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Bell, House, User, Users, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { tapHaptic } from '@/components/motion';
import { Text } from '@/components/ui';
import { useNotifications } from '@/features/notifications/api';
import { colors, fonts, radius, shadow, space, tones } from '@/theme/tokens';

const ICONS: Record<string, LucideIcon> = {
  index: House,
  helpers: Users,
  houses: Users,
  activity: Bell,
  profile: User,
};

function TabItem({
  icon: Icon,
  focused,
  badge,
  onPress,
  onLongPress,
  accessibilityLabel,
}: {
  icon: LucideIcon;
  focused: boolean;
  badge?: number;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        if (!focused) tapHaptic();
        onPress();
      }}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <View style={[styles.iconWrap, focused && styles.pill]}>
        <Icon size={22} strokeWidth={focused ? 2.1 : 1.75} color={focused ? colors.onPrimary : colors.textMuted} />
        {badge ? (
          <View style={styles.badge}>
            <Text variant="caption" color={colors.onPrimary} style={styles.badgeText}>
              {badge > 9 ? '9+' : String(badge)}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** A floating paper tab bar with icons only (the name is read out by screen readers); the active icon sits in an indigo pill. */
function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.barWrap, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
      <View style={styles.bar} role="tablist">
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          const badge = typeof options.tabBarBadge === 'number' ? options.tabBarBadge : undefined;
          return (
            <TabItem
              key={route.key}
              icon={ICONS[route.name] ?? House}
              focused={focused}
              badge={badge}
              accessibilityLabel={`${label}, ${index + 1} / ${state.routes.length}`}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}

/** Bottom tabs, the same shape for both roles: Home · Helpers/My houses · Activity · Profile. */
export function RoleTabs({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen
        name={role === 'owner' ? 'helpers' : 'houses'}
        options={{ title: role === 'owner' ? t('tabs.helpers') : t('tabs.houses') }}
      />
      <Tabs.Screen
        name="activity"
        options={{ title: t('tabs.activity'), tabBarBadge: unread > 0 ? unread : undefined }}
      />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barWrap: { backgroundColor: colors.bg, paddingHorizontal: space.md, paddingTop: space.xs },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: space.sm,
    ...shadow.lifted,
  },
  item: { flex: 1, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  iconWrap: { width: 56, height: 36, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: radius.pill, backgroundColor: colors.primary },
  badge: {
    position: 'absolute',
    top: -4,
    right: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: tones.accent.fg, // deep terracotta: white text passes 4.5:1
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12, fontFamily: fonts.semibold },
});
