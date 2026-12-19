import { router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useAddHelperDraft } from '@/features/employment/draft';
import { InviteShareButton } from '@/features/employment/InviteShare';
import { formatPhone } from '@/lib/phone';
import { colors, radius, space } from '@/theme/tokens';

export default function InvitationSent() {
  const { t } = useTranslation();
  const { draft, reset } = useAddHelperDraft();
  const name = draft.helperName ?? '';
  const phone = draft.helperPhone ?? '';

  const done = () => {
    reset();
    router.dismissTo('/owner');
  };

  return (
    <Screen
      scroll={false}
      footer={
        <>
          {phone ? <InviteShareButton name={name} phone={phone} variant="primary" /> : null}
          <Button label={t('common.done')} variant="tertiary" onPress={done} />
        </>
      }
    >
      <View style={styles.center}>
        <View style={styles.icon}>
          <MailCheck size={32} strokeWidth={1.75} color={colors.primary} />
        </View>
        <Text variant="heading" align="center">
          {t('addHelper.sentTitle')}
        </Text>
        <Text variant="body" muted align="center">
          {t('employment.waitingBody', { name, phone: formatPhone(phone) })}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  icon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
});
