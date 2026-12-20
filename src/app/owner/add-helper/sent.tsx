import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Appear, SuccessCheck } from '@/components/motion';
import { AppHeader, Button, Screen, Text } from '@/components/ui';
import { useAddHelperDraft } from '@/features/employment/draft';
import { InviteCodeCard } from '@/features/employment/InviteShare';

/** After adding a helper: the invite code to pass on. */
export default function InvitationSent() {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const { draft, reset } = useAddHelperDraft();
  const name = draft.helperName ?? '';

  const done = () => {
    reset();
    router.dismissTo('/owner');
  };

  return (
    <Screen footer={<Button label={t('common.done')} variant="secondary" onPress={done} />}>
      <View style={styles.check}>
        <SuccessCheck size={76} />
      </View>
      <AppHeader title={t('addHelper.sentTitle')} />
      <Text variant="body" muted>
        {t('invite.sentBody', { name })}
      </Text>
      {employmentId ? (
        <Appear index={2}>
          <InviteCodeCard employmentId={employmentId} name={name} />
        </Appear>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ check: { alignItems: 'flex-start' } });
