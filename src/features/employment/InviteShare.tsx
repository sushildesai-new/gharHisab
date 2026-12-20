import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share, StyleSheet, View } from 'react-native';
import { Share2 } from 'lucide-react-native';

import { Button, Card, ConfirmSheet, Text } from '@/components/ui';
import { formatInviteCode, useInviteCode, useRenewInviteCode } from '@/features/invitations/api';
import { CodeTiles } from '@/features/invitations/CodeTiles';
import { errorMessage } from '@/lib/errors';
import { colors, radius, space } from '@/theme/tokens';

/**
 * The invite code for a helper who has not joined yet. The owner reads it out or shares it
 * through their own WhatsApp/SMS (the phone's Share sheet; no messaging service is involved).
 * Whoever enters the code can join, so "Get a new code" replaces it if it went to the wrong person.
 */
export function InviteCodeCard({ employmentId, name }: { employmentId: string; name: string }) {
  const { t } = useTranslation();
  const query = useInviteCode(employmentId);
  const renew = useRenewInviteCode(employmentId);
  const [confirmRenew, setConfirmRenew] = useState(false);
  const [error, setError] = useState<string>();
  const code = query.data;

  return (
    <Card>
      <Text variant="label" muted>
        {t('invite.codeLabel')}
      </Text>
      <View style={styles.codeBox}>
        <CodeTiles code={code} />
      </View>
      <Text variant="body" muted>
        {t('invite.howTo', { name })}
      </Text>
      {error ? (
        <Text variant="caption" color={colors.danger}>
          {error}
        </Text>
      ) : null}
      <Button
        label={t('invite.share')}
        icon={Share2}
        variant="celebrate"
        disabled={!code}
        onPress={() => code && Share.share({ message: t('invite.shareMessage', { name, code: formatInviteCode(code) }) })}
      />
      <Button
        label={t('invite.newCode')}
        variant="tertiary"
        disabled={!code || renew.isPending}
        onPress={() => setConfirmRenew(true)}
      />
      <ConfirmSheet
        visible={confirmRenew}
        title={t('invite.newCodeTitle')}
        body={t('invite.newCodeBody')}
        confirmLabel={t('invite.newCode')}
        cancelLabel={t('common.back')}
        loading={renew.isPending}
        onCancel={() => setConfirmRenew(false)}
        onConfirm={() =>
          renew.mutate(undefined, {
            onSuccess: () => {
              setError(undefined);
              setConfirmRenew(false);
            },
            onError: (e) => {
              setConfirmRenew(false);
              setError(errorMessage(t, e));
            },
          })
        }
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  codeBox: {
    backgroundColor: colors.bgDeep,
    borderRadius: radius.lg,
    paddingVertical: space.lg,
    paddingHorizontal: space.md,
    alignItems: 'center',
  },
});
