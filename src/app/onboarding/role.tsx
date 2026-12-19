import { router } from 'expo-router';
import { HandHeart, House, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppHeader, Screen, Text } from '@/components/ui';
import { useUpdateProfile, type AppView } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { colors, radius, sizes, space } from '@/theme/tokens';

function RoleOption({
  icon: Icon,
  title,
  body,
  onPress,
  disabled,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Icon size={26} strokeWidth={sizes.iconStroke} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <Text variant="subtitle">{title}</Text>
        <Text variant="body" muted>
          {body}
        </Text>
      </View>
    </Pressable>
  );
}

/** Picks the starting view only. Access always comes from the employments a person is part of. */
export default function RoleScreen() {
  const { t } = useTranslation();
  const update = useUpdateProfile();

  const choose = (view: AppView) =>
    update.mutate(
      { default_view: view },
      {
        onSuccess: () => router.replace('/'),
        onError: (e) => Alert.alert(errorMessage(t, e)),
      },
    );

  return (
    <Screen>
      <AppHeader title={t('onboarding.roleTitle')} />
      <Text variant="body" muted>
        {t('onboarding.roleBody')}
      </Text>
      <View style={styles.options}>
        <RoleOption
          icon={House}
          title={t('onboarding.roleOwner')}
          body={t('onboarding.roleOwnerBody')}
          onPress={() => choose('owner')}
          disabled={update.isPending}
        />
        <RoleOption
          icon={HandHeart}
          title={t('onboarding.roleHelper')}
          body={t('onboarding.roleHelperBody')}
          onPress={() => choose('helper')}
          disabled={update.isPending}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  options: { gap: space.md },
  option: {
    flexDirection: 'row',
    gap: space.lg,
    alignItems: 'center',
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  icon: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
});
