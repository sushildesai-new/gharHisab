import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Bell, House, User, Users, type LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { tapHaptic } from '@/components/motion';
import { Text } from '@/components/ui';
import { useNotifications } from '@/features/notifications/api';
import { colors, fonts, motion, radius, shadow, space, tones } from '@/theme/tokens';

const ICONS: Record<string, LucideIcon> = {
  index: House,
  helpers: Users,
  houses: Users,
  activity: Bell,
  profile: User,
};

function TabItem({
  label,
  icon: Icon,
  focused,
  badge,
  onPress,
  onLongPress,
  accessibilityLabel,
}: {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  badge?: number;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityLabel: string;
}) {
  const lift = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    lift.value = withSpring(focused ? 1 : 0, motion.bouncy);
  }, [focused, lift]);
  const pill = useAnimatedStyle(() => ({
    opacity: lift.value,
    transform: [{ scaleX: 0.6 + 0.4 * lift.value }],
  }));
  const icon = useAnimatedStyle(() => ({ transform: [{ translateY: -2 * lift.value }] }));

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
      <View style={styles.iconWrap}>
        <Animated.View style={[styles.pill, pill]} />
        <Animated.View style={icon}>
          <Icon size={22} strokeWidth={focused ? 2.1 : 1.75} color={focused ? colors.onPrimary : colors.textMuted} />
        </Animated.View>
        {badge ? (
          <View style={styles.badge}>
            <Text variant="caption" color={colors.onPrimary} style={styles.badgeText}>
              {badge > 9 ? '9+' : String(badge)}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="caption" color={focused ? colors.primary : colors.textMuted} style={focused ? styles.labelOn : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A floating paper tab bar; the active tab's icon sits in an indigo pill that springs in. */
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
              label={label}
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
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52, justifyContent: 'center' },
  iconWrap: { width: 52, height: 32, alignItems: 'center', justifyContent: 'center' },
  pill: { ...StyleSheet.absoluteFill, borderRadius: radius.pill, backgroundColor: colors.primary },
  labelOn: { fontFamily: fonts.medium },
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
