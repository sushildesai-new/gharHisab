import { format } from 'date-fns';
import { router } from 'expo-router';
import { UserPlus, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader, Button, Card, EmptyState, LoadError, Loading, MoneyText, Text } from '@/components/ui';
import { useProfile } from '@/features/auth/api';
import { useEmploymentsAs } from '@/features/employment/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { colors, sizes, space } from '@/theme/tokens';

export default function OwnerHome() {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const query = useEmploymentsAs('owner');

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={query.refetch} />
    );
  }

  const employments = query.data ?? [];
  const live = employments.filter((e) => e.status !== 'ended');
  const agreedTotal = live
    .filter((e) => e.status === 'active')
    .reduce((sum, e) => sum + (e.monthlySalaryPaise ?? 0), 0);
  const addHelper = () => router.push('/owner/add-helper');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        <AppHeader title={profile?.full_name ?? ''} context={format(new Date(), 'MMMM yyyy')} />

        {live.length === 0 ? (
          <Card>
            <EmptyState
              icon={Users}
              title={t('empty.noHelpersTitle')}
              body={t('empty.noHelpersBody')}
              actionLabel={t('ownerHome.addHelper')}
              onAction={addHelper}
            />
          </Card>
        ) : (
          <>
            <Card>
              <Text variant="label" muted>
                {t('ownerHome.agreedTotal')}
              </Text>
              <MoneyText paise={agreedTotal} />
              <Text variant="caption" muted>
                {t('ownerHome.agreedTotalHint')}
              </Text>
            </Card>

            <Text variant="subtitle">{t('ownerHome.yourHelpers')}</Text>
            <Card style={styles.list}>
              {live.map((e) => (
                <EmploymentRow key={e.employmentId} employment={e} />
              ))}
            </Card>
            <Button
              label={t('ownerHome.addHelper')}
              icon={UserPlus}
              variant="secondary"
              onPress={addHelper}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl },
  list: { gap: 0, paddingVertical: space.xs },
});
