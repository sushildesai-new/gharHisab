import { Tabs } from 'expo-router/js-tabs';
import { Bell, House, User, Users, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import { useNotifications } from '@/features/notifications/api';
import { colors, fonts } from '@/theme/tokens';

function TabIcon({ icon: Icon, color, size }: { icon: LucideIcon; color: ColorValue; size: number }) {
  return <Icon color={typeof color === 'string' ? color : undefined} size={size} strokeWidth={1.75} />;
}

type IconProps = { color: ColorValue; size: number };
const HomeIcon = (p: IconProps) => <TabIcon icon={House} {...p} />;
const PeopleIcon = (p: IconProps) => <TabIcon icon={Users} {...p} />;
const BellIcon = (p: IconProps) => <TabIcon icon={Bell} {...p} />;
const UserIcon = (p: IconProps) => <TabIcon icon={User} {...p} />;

/** Bottom tabs, the same shape for both roles: Home · Helpers/My houses · Activity · Profile. */
export function RoleTabs({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, minHeight: 60 },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: HomeIcon }} />
      <Tabs.Screen
        name={role === 'owner' ? 'helpers' : 'houses'}
        options={{ title: role === 'owner' ? t('tabs.helpers') : t('tabs.houses'), tabBarIcon: PeopleIcon }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: t('tabs.activity'),
          tabBarIcon: BellIcon,
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger },
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: UserIcon }} />
    </Tabs>
  );
}
