import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  ConfirmSheet,
  Input,
  LoadError,
  Loading,
  Screen,
  Sheet,
  Text,
} from '@/components/ui';
import { celebrate } from '@/components/motion';
import { useEmployment } from '@/features/employment/api';
import { stepMonth } from '@/features/attendance/MonthCalendar';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatINR, parseRupeesToPaise } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';
import { todayIST } from '@/lib/today';
import { colors, radius } from '@/theme/tokens';

import {
  useAddBonus,
  useRemoveBonus,
  useReversePayment,
  useSettleMonth,
  type BonusRow,
  type PaymentRow,
} from './api';
import { MonthStatement, monthLabel } from './MonthStatement';
import { useStatement } from './useStatement';

/** One month's salary statement. Owners can record, reverse, add a bonus and settle. */
export function SalaryScreen({ role }: { role: 'owner' | 'helper' }) {
  const { t } = useTranslation();
  const { employmentId, month: monthParam } = useLocalSearchParams<{
    employmentId: string;
    month?: string;
  }>();
  const employment = useEmployment(employmentId);
  const e = employment.data;
  const today = todayIST();
  const [month, setMonth] = useState(monthParam ?? today.slice(0, 7));
  const st = useStatement(e, month);
  useRefreshOnFocus(st.refetch, employment.refetch);

  const reverse = useReversePayment();
  const addBonus = useAddBonus();
  const removeBonus = useRemoveBonus();
  const settle = useSettleMonth();
  const [reversing, setReversing] = useState<PaymentRow | null>(null);
  const [removing, setRemoving] = useState<BonusRow | null>(null);
  const [bonusOpen, setBonusOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [text, setText] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (employment.isPending || (st.isPending && !st.salary)) return <Loading />;
  if (employment.isError || st.isError || !e || !st.salary || !st.records) {
    return <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={st.refetch} />;
  }

  const s = st.salary;
  const owner = role === 'owner';
  const open = s.status === 'open';
  const canAct = owner && open;
  const lastMonth = (e.endDate && e.endDate < today ? e.endDate : today).slice(0, 7);
  const prev = stepMonth(month, -1, e.startDate.slice(0, 7), lastMonth);
  const next = stepMonth(month, 1, e.startDate.slice(0, 7), lastMonth);
  const closeSheets = () => {
    setReversing(null);
    setRemoving(null);
    setBonusOpen(false);
    setSettleOpen(false);
    setText('');
    setAmount('');
    setError(null);
  };
  const onError = (err: unknown) => setError(errorMessage(t, err));
  const back = () => (router.canGoBack() ? router.back() : router.replace(owner ? '/owner' : '/helper'));

  return (
    <Screen
      footer={
        canAct ? (
          <>
            {s.pendingPaise > 0 ? (
              <Button
                label={t('payments.record')}
                onPress={() =>
                  router.push({
                    pathname: '/owner/helper/[employmentId]/pay',
                    params: { employmentId: e.employmentId, month },
                  })
                }
              />
            ) : null}
            {s.settleBlocker === null ? (
              <Button label={t('salary.settle')} variant="secondary" onPress={() => setSettleOpen(true)} />
            ) : null}
            <Button label={t('salary.addBonus')} variant="tertiary" onPress={() => setBonusOpen(true)} />
          </>
        ) : undefined
      }
    >
      <AppHeader
        title={t('salary.title')}
        context={e.counterpartName}
        onBack={back}
        backLabel={t('common.back')}
      />
      <View style={styles.switcher}>
        <MonthArrow
          icon={ChevronLeft}
          label={t('attendance.prevMonth')}
          onPress={prev ? () => setMonth(prev) : undefined}
        />
        <Text variant="subtitle" accessibilityRole="header">
          {monthLabel(month)}
        </Text>
        <MonthArrow
          icon={ChevronRight}
          label={t('attendance.nextMonth')}
          onPress={next ? () => setMonth(next) : undefined}
        />
      </View>

      <MonthStatement
        salary={s}
        lines={st.lines}
        payments={st.records.payments}
        bonuses={st.records.bonuses}
        onPressPayment={canAct ? setReversing : undefined}
        onPressBonus={canAct ? setRemoving : undefined}
      />

      {owner && open && s.settleBlocker && s.settleBlocker !== 'still_to_pay' ? (
        <Text variant="caption" muted>
          {t(`salary.blocker.${s.settleBlocker}`)}
        </Text>
      ) : null}
      {!open ? (
        <Text variant="caption" muted>
          {t('salary.settledNote')}
        </Text>
      ) : null}

      <Sheet visible={!!reversing} onClose={closeSheets} closeLabel={t('common.cancel')}>
        <Text variant="title">
          {t('payments.reverseTitle', { amount: reversing ? formatINR(reversing.amountPaise) : '' })}
        </Text>
        <Text variant="body" muted>
          {t('payments.reverseBody', { name: e.counterpartName })}
        </Text>
        <Input label={t('payments.reverseReason')} value={text} onChangeText={setText} maxLength={300} />
        {error ? <Text color={colors.danger}>{error}</Text> : null}
        <Button
          label={t('payments.reverse')}
          variant="danger"
          loading={reverse.isPending}
          disabled={!text.trim()}
          onPress={() =>
            reversing &&
            reverse.mutate({ paymentId: reversing.id, reason: text }, { onSuccess: closeSheets, onError })
          }
        />
        <Button label={t('common.back')} variant="tertiary" onPress={closeSheets} />
      </Sheet>

      <Sheet visible={bonusOpen} onClose={closeSheets} closeLabel={t('common.cancel')}>
        <Text variant="title">{t('salary.addBonusTitle', { month: monthLabel(month) })}</Text>
        <Input
          label={t('salary.bonusAmount')}
          prefix="₹"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <Input
          label={t('salary.bonusNote')}
          hint={t('salary.bonusNoteHint')}
          value={text}
          onChangeText={setText}
          maxLength={300}
        />
        {error ? <Text color={colors.danger}>{error}</Text> : null}
        <Button
          label={t('salary.addBonus')}
          loading={addBonus.isPending}
          onPress={() => {
            const paise = parseRupeesToPaise(amount);
            if (!paise) return setError(t('errors.invalid_amount'));
            if (!text.trim()) return setError(t('errors.note_required'));
            addBonus.mutate(
              { employmentId: e.employmentId, month, amountPaise: paise, note: text },
              {
                onSuccess: () => {
                  closeSheets();
                  celebrate({
                    title: t('celebrate.bonusAdded'),
                    body: t('celebrate.bonusAddedBody', { amount: formatINR(paise), name: e.counterpartName }),
                    petals: true,
                  });
                },
                onError,
              },
            );
          }}
        />
        <Button label={t('common.back')} variant="tertiary" onPress={closeSheets} />
      </Sheet>

      <ConfirmSheet
        visible={!!removing}
        title={t('salary.removeBonusTitle', { amount: removing ? formatINR(removing.amountPaise) : '' })}
        body={removing?.note}
        confirmLabel={t('salary.removeBonus')}
        cancelLabel={t('common.back')}
        destructive
        loading={removeBonus.isPending}
        onCancel={closeSheets}
        onConfirm={() =>
          removing &&
          removeBonus.mutate(removing.id, {
            onSuccess: closeSheets,
            onError: (err) => {
              closeSheets();
              setError(errorMessage(t, err));
            },
          })
        }
      />

      <ConfirmSheet
        visible={settleOpen}
        title={t('salary.settleTitle', { month: monthLabel(month) })}
        body={t('salary.settleBody', { name: e.counterpartName, amount: formatINR(s.paidPaise) })}
        confirmLabel={t('salary.settle')}
        cancelLabel={t('common.back')}
        loading={settle.isPending}
        onCancel={closeSheets}
        onConfirm={() =>
          settle.mutate(
            { employmentId: e.employmentId, month },
            {
              onSuccess: () => {
                closeSheets();
                celebrate({
                  title: t('celebrate.settled', { month: monthLabel(month) }),
                  body: t('celebrate.settledBody'),
                  petals: true,
                });
              },
              onError: (err) => {
                closeSheets();
                setError(errorMessage(t, err));
              },
            },
          )
        }
      />
      {error && !reversing && !bonusOpen ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </Screen>
  );
}

function MonthArrow({
  icon: Icon,
  label,
  onPress,
}: {
  icon: typeof ChevronLeft;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
    >
      <Icon size={22} color={onPress ? colors.text : colors.disabled} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  switcher: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  pressed: { opacity: 0.6 },
});
