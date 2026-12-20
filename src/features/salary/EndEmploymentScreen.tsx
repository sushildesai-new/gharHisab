import { format, parseISO } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  ConfirmSheet,
  Input,
  LoadError,
  Loading,
  Screen,
  Text,
} from '@/components/ui';
import { daysInMonth, parseMonth, type ISODate } from '@/domain/dates';
import { useEmployment } from '@/features/employment/api';
import { formatINR } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';
import { todayIST } from '@/lib/today';
import { colors, space } from '@/theme/tokens';

import { useEndEmployment, type MonthSalary } from './api';
import { SalaryHero } from './MonthStatement';

function parseTypedDate(input: string): ISODate | null {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(input.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

/** End the work arrangement: choose the last working day, see the final amount (D3), confirm. */
export function EndEmploymentScreen({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const { employmentId } = useLocalSearchParams<{ employmentId: string }>();
  const employment = useEmployment(employmentId);
  const e = employment.data;
  const today = todayIST();
  const { year, month } = parseMonth(today.slice(0, 7));
  const monthEnd = `${today.slice(0, 7)}-${String(daysInMonth(year, month)).padStart(2, '0')}`;
  const [choice, setChoice] = useState<'today' | 'monthEnd' | 'other'>('today');
  const [typed, setTyped] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = useEndEmployment();
  const end = useEndEmployment();
  const [final, setFinal] = useState<MonthSalary | null>(null);

  const lastDay = choice === 'today' ? today : choice === 'monthEnd' ? monthEnd : parseTypedDate(typed);
  const { mutate: runPreview } = preview;

  // Ask the server for the final amount whenever the chosen day changes.
  useEffect(() => {
    if (!employmentId || !lastDay) return;
    runPreview(
      { employmentId, lastDay, confirm: false },
      {
        onSuccess: (s) => {
          setFinal(s);
          setError(null);
        },
        onError: (err) => {
          setFinal(null);
          setError(errorMessage(t, err));
        },
      },
    );
  }, [employmentId, lastDay, runPreview, t]);

  if (employment.isPending) return <Loading />;
  if (employment.isError || !e) {
    return (
      <LoadError
        message={t('errors.not_found')}
        retryLabel={t('common.retry')}
        onRetry={employment.refetch}
      />
    );
  }
  if (e.status !== 'active') {
    return (
      <Screen>
        <AppHeader title={t('endJob.title')} onBack={() => router.back()} backLabel={t('common.back')} />
        <Text variant="body" muted>
          {t('errors.employment_not_active')}
        </Text>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <Button
          label={t('endJob.continue')}
          variant="danger"
          disabled={!final || !lastDay}
          onPress={() => setConfirming(true)}
        />
      }
    >
      <AppHeader
        title={t('endJob.title')}
        context={e.counterpartName}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Text variant="body" muted>
        {t(role === 'owner' ? 'endJob.introOwner' : 'endJob.introHelper', { name: e.counterpartName })}
      </Text>

      <View style={styles.group}>
        <Text variant="label">{t('endJob.lastDay')}</Text>
        <View style={styles.chips}>
          <Chip
            label={t('payments.today')}
            selected={choice === 'today'}
            onPress={() => setChoice('today')}
          />
          <Chip
            label={t('endJob.monthEnd', { date: format(parseISO(monthEnd), 'd MMM') })}
            selected={choice === 'monthEnd'}
            onPress={() => setChoice('monthEnd')}
          />
          <Chip
            label={t('payments.otherDate')}
            selected={choice === 'other'}
            onPress={() => setChoice('other')}
          />
        </View>
        {choice === 'other' ? (
          <Input
            label={t('payments.dateLabel')}
            placeholder="DD-MM-YYYY"
            hint={t('endJob.dateHint')}
            value={typed}
            onChangeText={setTyped}
            keyboardType="numbers-and-punctuation"
          />
        ) : null}
      </View>

      {final && lastDay ? (
        <Card>
          <Text variant="subtitle">
            {t('endJob.finalMonth', { month: format(parseISO(lastDay), 'MMMM') })}
          </Text>
          <Text variant="body" muted>
            {t('endJob.daysPaid', { count: final.activeDays, total: final.daysInMonth })}
          </Text>
          <Row label={t('salary.monthTotal')} value={formatINR(final.payablePaise)} />
          {final.deductionsPaise > 0 ? (
            <Row
              label={t('salary.absentDays', { count: final.absentDays })}
              value={`−${formatINR(final.deductionsPaise)}`}
            />
          ) : null}
          <Row label={t('salary.paid')} value={formatINR(final.paidPaise + final.creditPaise)} />
          <SalaryHero salary={final} />
          {final.earlierPendingPaise > 0 ? (
            <Text variant="body" color={colors.warning}>
              {t('salary.earlierPending', { amount: formatINR(final.earlierPendingPaise) })}
            </Text>
          ) : null}
          {final.underReviewDays > 0 ? (
            <Text variant="caption" muted>
              {t('endJob.reviewNote')}
            </Text>
          ) : null}
        </Card>
      ) : null}
      {error ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <ConfirmSheet
        visible={confirming}
        title={t('endJob.confirmTitle', { name: e.counterpartName })}
        body={t('endJob.confirmBody', { date: lastDay ? format(parseISO(lastDay), 'd MMMM yyyy') : '' })}
        confirmLabel={t('endJob.confirm')}
        cancelLabel={t('common.back')}
        destructive
        loading={end.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          lastDay &&
          end.mutate(
            { employmentId: e.employmentId, lastDay, confirm: true },
            {
              onSuccess: () => router.replace(role === 'owner' ? '/owner' : '/helper'),
              onError: (err) => {
                setConfirming(false);
                setError(errorMessage(t, err));
              },
            },
          )
        }
      />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text variant="body" muted style={styles.flex}>
        {label}
      </Text>
      <Text variant="body">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
});
