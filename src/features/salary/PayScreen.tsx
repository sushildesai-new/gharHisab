import { format, parseISO } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  AmountField,
  AppHeader,
  Button,
  Chip,
  ConfirmSheet,
  Input,
  LoadError,
  Loading,
  Screen,
  Text,
} from '@/components/ui';
import { celebrate } from '@/components/motion';
import type { ISODate } from '@/domain/dates';
import { useEmployment } from '@/features/employment/api';
import { formatINR, parseRupeesToPaise } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';
import { todayIST } from '@/lib/today';
import { colors, space } from '@/theme/tokens';

import { useRecordPayment, useSalaries, type PaymentMethod } from './api';
import { monthLabel } from './MonthStatement';
import { payableMonths } from './SalaryCard';

const METHODS: PaymentMethod[] = ['cash', 'upi', 'bank_transfer', 'other'];

function daysAgo(today: ISODate, n: number): ISODate {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/** "DD-MM-YYYY" or "DD/MM/YYYY" → ISO date, or null. */
function parseTypedDate(input: string): ISODate | null {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(input.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

/** Owner records money given to the helper, for one month. */
export function PayScreen() {
  const { t } = useTranslation();
  const { employmentId, month: monthParam } = useLocalSearchParams<{
    employmentId: string;
    month?: string;
  }>();
  const employment = useEmployment(employmentId);
  const e = employment.data;
  const today = todayIST();
  const months = e ? payableMonths(e, today) : [];
  const salaries = useSalaries(employmentId, months);
  const record = useRecordPayment();

  const [month, setMonth] = useState<string | null>(monthParam ?? null);
  const [amount, setAmount] = useState<string | null>(null);
  const [when, setWhen] = useState<'today' | 'yesterday' | 'other'>('today');
  const [typedDate, setTypedDate] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [advance, setAdvance] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (employment.isPending || salaries.some((q) => q.isPending)) return <Loading />;
  if (employment.isError || !e || salaries.some((q) => q.isError)) {
    return (
      <LoadError
        message={t('errors.loadFailed')}
        retryLabel={t('common.retry')}
        onRetry={employment.refetch}
      />
    );
  }

  const byMonth = new Map(salaries.map((q) => [q.data!.month, q.data!]));
  const open = months.filter((m) => byMonth.get(m)?.status === 'open');
  // Default: the oldest open month that still has money to pay, else the newest open month.
  const oldestUnpaid = [...open].reverse().find((m) => (byMonth.get(m)?.pendingPaise ?? 0) > 0);
  const chosen = month && open.includes(month) ? month : (oldestUnpaid ?? open[0] ?? null);
  const s = chosen ? byMonth.get(chosen) : undefined;
  const isCurrent = chosen === today.slice(0, 7);
  const amountText = amount ?? (s && s.pendingPaise > 0 ? String(s.pendingPaise / 100) : '');
  const paise = parseRupeesToPaise(amountText);
  const paidOn =
    when === 'today' ? today : when === 'yesterday' ? daysAgo(today, 1) : parseTypedDate(typedDate);

  if (!chosen || !s) {
    return (
      <Screen>
        <AppHeader
          title={t('payments.record')}
          context={e.counterpartName}
          onBack={() => router.back()}
          backLabel={t('common.back')}
        />
        <Text variant="body" muted>
          {t('payments.noOpenMonth')}
        </Text>
      </Screen>
    );
  }

  const review = () => {
    setError(null);
    if (!paise) return setError(t('errors.invalid_amount'));
    if (!paidOn || paidOn > today) return setError(t('errors.invalid_paid_on'));
    setConfirming(true);
  };
  const submit = () =>
    record.mutate(
      {
        employmentId: e.employmentId,
        month: chosen,
        amountPaise: paise!,
        paidOn: paidOn!,
        method,
        kind: advance && isCurrent ? 'advance' : 'salary',
        note,
      },
      {
        onSuccess: () => {
          celebrate({
            title: t('celebrate.paymentSaved'),
            body: t('celebrate.paymentSavedBody', { amount: formatINR(paise!), name: e.counterpartName }),
          });
          router.back();
        },
        onError: (err) => {
          setConfirming(false);
          setError(errorMessage(t, err));
        },
      },
    );

  return (
    <Screen footer={<Button label={t('payments.review')} variant="celebrate" onPress={review} />}>
      <AppHeader
        title={t('payments.record')}
        context={e.counterpartName}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />

      <View style={styles.group}>
        <Text variant="label">{t('payments.forMonth')}</Text>
        <View style={styles.chips}>
          {open.map((m) => (
            <Chip
              key={m}
              label={format(parseISO(`${m}-01`), 'MMM yyyy')}
              selected={m === chosen}
              onPress={() => {
                setMonth(m);
                setAmount(null);
                if (m !== today.slice(0, 7)) setAdvance(false);
              }}
            />
          ))}
        </View>
        <Text variant="body" muted>
          {s.overpaidPaise > 0
            ? t('payments.monthOverpaid', { amount: formatINR(s.overpaidPaise) })
            : t('payments.monthPending', { amount: formatINR(s.pendingPaise) })}
        </Text>
      </View>

      <AmountField label={t('payments.amount')} value={amountText} onChangeText={setAmount} />

      <View style={styles.group}>
        <Text variant="label">{t('payments.paidOn')}</Text>
        <View style={styles.chips}>
          <Chip label={t('payments.today')} selected={when === 'today'} onPress={() => setWhen('today')} />
          <Chip
            label={t('payments.yesterday')}
            selected={when === 'yesterday'}
            onPress={() => setWhen('yesterday')}
          />
          <Chip
            label={t('payments.otherDate')}
            selected={when === 'other'}
            onPress={() => setWhen('other')}
          />
        </View>
        {when === 'other' ? (
          <Input
            label={t('payments.dateLabel')}
            placeholder="DD-MM-YYYY"
            value={typedDate}
            onChangeText={setTypedDate}
            keyboardType="numbers-and-punctuation"
          />
        ) : null}
      </View>

      <View style={styles.group}>
        <Text variant="label">{t('payments.how')}</Text>
        <View style={styles.chips}>
          {METHODS.map((m) => (
            <Chip
              key={m}
              label={t(`payments.method.${m}`)}
              selected={method === m}
              onPress={() => setMethod(m)}
            />
          ))}
        </View>
      </View>

      {isCurrent ? (
        <View style={styles.group}>
          <Chip label={t('payments.isAdvance')} selected={advance} onPress={() => setAdvance(!advance)} />
          <Text variant="caption" muted>
            {t('payments.advanceHint')}
          </Text>
        </View>
      ) : null}

      <Input label={t('payments.note')} value={note} onChangeText={setNote} maxLength={300} />
      {error ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <ConfirmSheet
        visible={confirming}
        title={t(advance && isCurrent ? 'payments.confirmAdvance' : 'payments.confirmTitle', {
          amount: paise ? formatINR(paise) : '',
          name: e.counterpartName,
          month: monthLabel(chosen),
        })}
        body={t('payments.confirmBody', {
          date: paidOn ? format(parseISO(paidOn), 'd MMM yyyy') : '',
          method: t(`payments.method.${method}`),
          name: e.counterpartName,
        })}
        confirmLabel={t('payments.save')}
        cancelLabel={t('common.back')}
        loading={record.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={submit}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
