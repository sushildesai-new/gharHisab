import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { workTypeLabel } from '@/features/employment/format';
import { formatINR } from '@/lib/currency';
import { colors, radius, space } from '@/theme/tokens';

import type { PendingInvitation } from './api';

export function InvitationCard({ invitation: inv }: { invitation: PendingInvitation }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Mail size={22} strokeWidth={1.75} color={colors.primary} />
        </View>
        <View style={styles.text}>
          <Text variant="subtitle">{inv.ownerName || inv.householdName}</Text>
          <Text variant="body" muted>
            {workTypeLabel(t, inv.workType, inv.workTypeOther)} ·{' '}
            {t('employment.perMonth', {
              amount: formatINR(inv.monthlySalaryPaise, { hidePaiseIfWhole: true }),
            })}
          </Text>
        </View>
      </View>
      <Button
        label={t('helperHome.review')}
        onPress={() =>
          router.push({
            pathname: '/helper/invitation/[invitationId]',
            params: { invitationId: inv.invitationId },
          })
        }
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderColor: colors.primary, borderWidth: 1.5 },
  row: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
});
