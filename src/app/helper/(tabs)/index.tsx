import { format } from 'date-fns';
import { House } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader, Card, EmptyState, LoadError, Loading, MoneyText, Text } from '@/components/ui';
import { useProfile } from '@/features/auth/api';
import { useEmploymentsAs } from '@/features/employment/api';
import { EmploymentRow } from '@/features/employment/EmploymentRow';
import { usePendingInvitations } from '@/features/invitations/api';
import { InvitationCard } from '@/features/invitations/InvitationCard';
import { formatPhone } from '@/lib/phone';
import { colors, sizes, space } from '@/theme/tokens';

export default function HelperHome() {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const houses = useEmploymentsAs('helper');
  const invitations = usePendingInvitations();

  if (houses.isPending || invitations.isPending) return <Loading />;
  if (houses.isError || invitations.isError) {
    return (
      <LoadError
        message={t('errors.loadFailed')}
        retryLabel={t('common.retry')}
        onRetry={() => {
          houses.refetch();
          invitations.refetch();
        }}
      />
    );
  }

  const active = (houses.data ?? []).filter((e) => e.status === 'active');
  const agreedTotal = active.reduce((sum, e) => sum + (e.monthlySalaryPaise ?? 0), 0);
  const refreshing = houses.isRefetching || invitations.isRefetching;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              houses.refetch();
              invitations.refetch();
            }}
          />
        }
      >
        <AppHeader title={profile?.full_name ?? ''} context={format(new Date(), 'MMMM yyyy')} />

        {invitations.data.length > 0 ? (
          <>
            <Text variant="subtitle">{t('helperHome.invitations')}</Text>
            {invitations.data.map((inv) => (
              <InvitationCard key={inv.invitationId} invitation={inv} />
            ))}
          </>
        ) : null}

        {active.length > 0 ? (
          <>
            <Card>
              <Text variant="label" muted>
                {t('helperHome.agreedTotal')}
              </Text>
              <MoneyText paise={agreedTotal} />
              <Text variant="caption" muted>
                {t('helperHome.agreedTotalHint')}
              </Text>
            </Card>
            <Text variant="subtitle">{t('helperHome.yourHouses')}</Text>
            <Card style={styles.list}>
              {active.map((e) => (
                <EmploymentRow key={e.employmentId} employment={e} />
              ))}
            </Card>
          </>
        ) : invitations.data.length === 0 ? (
          <Card>
            <EmptyState
              icon={House}
              title={t('helperHome.noHousesTitle')}
              body={t('helperHome.noHousesBody', { phone: profile ? formatPhone(profile.phone) : '' })}
            />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.screenPadding, gap: space.xl },
  list: { gap: 0, paddingVertical: space.xs },
});
