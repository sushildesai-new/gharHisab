import { format, parseISO } from 'date-fns';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Input, Sheet, StatusPill, Text } from '@/components/ui';
import { addMonths, daysInMonth, parseDate, type ISODate } from '@/domain/dates';
import { divRound } from '@/domain/salary';
import { formatINR } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';
import { colors, radius, space } from '@/theme/tokens';

import { useMarkAbsent, useMarkOwnerDayOff, useRaiseConcern, useRemoveMark, useResolveConcern } from './api';
import type { MonthDay } from './useMonthView';

/** Rule D5: days from the 1st of last month can still be changed. */
export function isEditable(date: ISODate, today: ISODate) {
  return date >= `${addMonths(today.slice(0, 7), -1)}-01`;
}

/** Owner day offs can be planned up to 60 days ahead (matches the server). */
function withinPlanning(date: ISODate, today: ISODate) {
  const limit = new Date(`${today}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + 60);
  return date <= limit.toISOString().slice(0, 10);
}

type Step = 'view' | 'absent' | 'dayOff' | 'concern' | 'resolve';

export function DaySheet({
  day,
  role,
  employmentId,
  counterpartName,
  today,
  onClose,
}: {
  day: MonthDay | null;
  role: 'owner' | 'helper';
  employmentId: string;
  counterpartName: string;
  today: ISODate;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('view');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const markAbsent = useMarkAbsent();
  const markDayOff = useMarkOwnerDayOff();
  const remove = useRemoveMark();
  const raise = useRaiseConcern();
  const resolve = useResolveConcern();
  const busy =
    markAbsent.isPending || markDayOff.isPending || remove.isPending || raise.isPending || resolve.isPending;

  if (!day) return null;

  const done = { onSuccess: onClose, onError: (err: unknown) => setError(errorMessage(t, err)) };
  const record = day.record;
  const concern = record?.concern ?? null;
  const editable = isEditable(day.date, today);
  // Rule D2: one day = monthly salary ÷ days in that month (the server's engine is the authority).
  const { year, month } = parseDate(day.date);
  const dayRate = day.agreement ? divRound(day.agreement.monthlySalaryPaise, daysInMonth(year, month)) : null;

  const owner = role === 'owner';
  const lines: string[] = [];
  if (record?.note) lines.push(t('attendance.noteLine', { note: record.note }));
  if (concern?.message) lines.push(t('attendance.concernLine', { message: concern.message }));
  if (concern?.status === 'resolved' && concern.resolutionNote) {
    lines.push(
      t(
        concern.resolution === 'kept_absent' ? 'attendance.keptAbsentLine' : 'attendance.changedPresentLine',
        {
          note: concern.resolutionNote,
        },
      ),
    );
  }

  let explain = t(`attendance.explain.${day.status}`, { name: counterpartName });
  if (day.status === 'working' && day.isFuture) explain = t('attendance.explain.future');
  if (day.status === 'working' && record?.state === 'resolved_present')
    explain = t('attendance.explain.resolvedPresent');

  const actions: React.ReactNode[] = [];
  if (step === 'view' && editable) {
    if (owner && day.status === 'working') {
      if (!day.isFuture) {
        actions.push(
          <Button
            key="a"
            label={t('attendance.markAbsent')}
            variant="danger"
            onPress={() => setStep('absent')}
          />,
        );
      }
      if (withinPlanning(day.date, today)) {
        actions.push(
          <Button
            key="o"
            label={t('attendance.markDayOff')}
            variant="secondary"
            onPress={() => setStep('dayOff')}
          />,
        );
      }
    }
    if (owner && day.status === 'owner_day_off' && !day.isFuture) {
      actions.push(
        <Button
          key="ma"
          label={t('attendance.markAbsentInstead')}
          variant="secondary"
          onPress={() => setStep('absent')}
        />,
      );
    }
    if (owner && (day.status === 'absent' || day.status === 'owner_day_off') && record) {
      actions.push(
        <Button
          key="r"
          label={t(day.status === 'absent' ? 'attendance.removeAbsent' : 'attendance.removeDayOff')}
          variant="tertiary"
          loading={remove.isPending}
          onPress={() => remove.mutate(record.id, done)}
        />,
      );
    }
    if (owner && day.status === 'under_review' && concern?.status === 'open') {
      actions.push(
        <Button key="v" label={t('attendance.answerConcern')} onPress={() => setStep('resolve')} />,
      );
    }
    if (!owner && day.status === 'absent' && record?.state === 'recorded') {
      actions.push(
        <Button
          key="c"
          label={t('attendance.raiseConcern')}
          variant="secondary"
          onPress={() => setStep('concern')}
        />,
      );
    }
  }

  return (
    <Sheet visible onClose={onClose} closeLabel={t('common.cancel')}>
      <Text variant="title">{format(parseISO(day.date), 'EEEE, d MMMM')}</Text>
      <View style={styles.row}>
        <StatusPill
          kind={day.status === 'working' && day.isFuture ? 'not_employed' : day.status}
          label={
            day.status === 'working' && day.isFuture ? t('attendance.upcoming') : t(`status.${day.status}`)
          }
        />
      </View>
      <Text variant="body" muted>
        {explain}
      </Text>
      {lines.map((l) => (
        <View key={l} style={styles.quote}>
          <Text variant="body">{l}</Text>
        </View>
      ))}
      {!editable && day.status !== 'not_employed' && day.status !== 'weekly_off' ? (
        <Text variant="caption" muted>
          {t('attendance.closed')}
        </Text>
      ) : null}

      {step === 'absent' ? (
        <>
          <Text variant="body">
            {t('attendance.absentConfirm', {
              name: counterpartName,
              amount: dayRate !== null ? formatINR(dayRate, { hidePaiseIfWhole: true }) : '',
            })}
          </Text>
          <Input label={t('attendance.noteOptional')} value={note} onChangeText={setNote} maxLength={300} />
          <Button
            label={t('attendance.markAbsent')}
            variant="danger"
            loading={markAbsent.isPending}
            onPress={() => markAbsent.mutate({ employmentId, date: day.date, note }, done)}
          />
        </>
      ) : null}
      {step === 'dayOff' ? (
        <>
          <Text variant="body">{t('attendance.dayOffConfirm', { name: counterpartName })}</Text>
          <Input label={t('attendance.noteOptional')} value={note} onChangeText={setNote} maxLength={300} />
          <Button
            label={t('attendance.markDayOff')}
            loading={markDayOff.isPending}
            onPress={() => markDayOff.mutate({ employmentId, date: day.date, note }, done)}
          />
        </>
      ) : null}
      {step === 'concern' && record ? (
        <>
          <Text variant="body">{t('attendance.concernBody', { name: counterpartName })}</Text>
          <Input
            label={t('attendance.concernMessage')}
            value={note}
            onChangeText={setNote}
            maxLength={300}
            multiline
          />
          <Button
            label={t('attendance.sendConcern')}
            loading={raise.isPending}
            onPress={() => raise.mutate({ exceptionId: record.id, message: note }, done)}
          />
        </>
      ) : null}
      {step === 'resolve' && concern ? (
        <>
          <Input
            label={t('attendance.replyLabel')}
            hint={t('attendance.replyHint', { name: counterpartName })}
            value={note}
            onChangeText={setNote}
            maxLength={300}
            multiline
          />
          <Button
            label={t('attendance.changeToPresent')}
            loading={resolve.isPending}
            disabled={!note.trim()}
            onPress={() => resolve.mutate({ concernId: concern.id, keepAbsent: false, note }, done)}
          />
          <Button
            label={t('attendance.keepAbsent')}
            variant="secondary"
            disabled={!note.trim() || busy}
            onPress={() => resolve.mutate({ concernId: concern.id, keepAbsent: true, note }, done)}
          />
        </>
      ) : null}

      {error ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        {actions}
        <Button
          label={step === 'view' ? t('common.done') : t('common.back')}
          variant="tertiary"
          disabled={busy}
          onPress={() => (step === 'view' ? onClose() : setStep('view'))}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.border,
    paddingLeft: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
  },
  actions: { gap: space.sm, marginTop: space.sm },
});
