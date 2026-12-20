import { router } from 'expo-router';
import { Ticket } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

/** Helper home: where to type an invite code from an employer. */
export function JoinCodeCard({ prominent }: { prominent: boolean }) {
  const { t } = useTranslation();
  return (
    <Card style={prominent ? styles.prominent : undefined}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Ticket size={22} strokeWidth={1.75} color={colors.primary} />
        </View>
        <View style={styles.text}>
          <Text variant="subtitle">{t('join.cardTitle')}</Text>
          <Text variant="body" muted>
            {t('join.cardBody')}
          </Text>
        </View>
      </View>
      <Button
        label={t('join.enterCode')}
        variant={prominent ? 'primary' : 'secondary'}
        onPress={() => router.push('/helper/join')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  prominent: { borderColor: colors.primary, borderWidth: 1.5 },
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
