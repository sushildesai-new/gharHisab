import { format, parseISO } from 'date-fns';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Card, ConfirmSheet, Input, Sheet, StatusPill, Text, type PillKind } from '@/components/ui';
import { countLeaveDays } from '@/domain/calendar';
import { toEngineVersions } from '@/domain/agreements';
import { useAgreements } from '@/features/agreements/api';
import type { MyEmployment } from '@/features/employment/api';
import { errorMessage } from '@/lib/errors';
import { space } from '@/theme/tokens';

import { useCancelLeave, useDecideLeave, useLeaveRequests, type LeaveRequest, type LeaveStatus } from './api';

const PILL: Record<LeaveStatus, PillKind> = {
  pending: 'pending',
  approved: 'leave',
  rejected: 'absent',
  cancelled: 'not_employed',
};

export function formatRange(start: string, end: string) {
  const s = parseISO(start);
  const e = parseISO(end);
  if (start === end) return format(s, 'EEE, d MMM');
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${format(s, 'd')}–${format(e, 'd MMM')}`
    : `${format(s, 'd MMM')} – ${format(e, 'd MMM')}`;
}

/** Leave on a detail page: what needs an answer first, then upcoming and recent requests. */
export function LeaveSection({ employment: e, today }: { employment: MyEmployment; today: string }) {
  const { t } = useTranslation();
  const owner = e.myRole === 'owner';
  const query = useLeaveRequests(e.employmentId);
  const agreements = useAgreements(e.employmentId);
  const decide = useDecideLeave();
  const cancel = useCancelLeave();
  const [rejecting, setRejecting] = useState<LeaveRequest | null>(null);
  const [cancelling, setCancelling] = useState<LeaveRequest | null>(null);
  const [reply, setReply] = useState('');

  const versions = agreements.data ? toEngineVersions(agreements.data) : [];
  const leaveDays = (l: LeaveRequest) =>
    countLeaveDays({
      start: l.startDate,
      end: l.endDate,
      employment: { startDate: e.startDate, endDate: e.endDate },
      agreements: versions,
    });
  const onError = (err: unknown) => Alert.alert(errorMessage(t, err));

  // Pending first, then current/upcoming approved, then the last few others.
  const all = query.data ?? [];
  const pending = all.filter((l) => l.status === 'pending');
  const upcoming = all.filter((l) => l.status === 'approved' && l.endDate >= today);
  const recent = all.filter((l) => !pending.includes(l) && !upcoming.includes(l)).slice(0, 3);
  const shown = [...pending, ...upcoming.reverse(), ...recent];
  const active = e.status === 'active';

  return (
    <Card>
      <View style={styles.titleRow}>
        <Text variant="subtitle" style={styles.flex}>
          {t('leave.title')}
        </Text>
        {pending.length > 0 ? (
          <StatusPill kind="pending" label={t('leave.waitingCount', { count: pending.length })} />
        ) : null}
      </View>
      {shown.length === 0 ? (
        <Text variant="body" muted>
          {t(owner ? 'leave.noneOwner' : 'leave.noneHelper')}
        </Text>
      ) : (
        shown.map((l) => (
          <View key={l.id} style={styles.item}>
            <View style={styles.titleRow}>
              <Text variant="label" style={styles.flex}>
                {formatRange(l.startDate, l.endDate)}
              </Text>
              <StatusPill kind={PILL[l.status]} label={t(`leave.status.${l.status}`)} />
            </View>
            <Text variant="body" muted>
              {[t('leave.days', { count: leaveDays(l) }), t(`leave.reason.${l.reason}`), l.note]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {l.decisionNote ? (
              <Text variant="caption" muted>
                {t('leave.replyLine', { note: l.decisionNote })}
              </Text>
            ) : null}
            {owner && l.status === 'pending' && active ? (
              <View style={styles.actions}>
                <Button
                  label={t('leave.approve')}
                  loading={decide.isPending && decide.variables?.leaveId === l.id && decide.variables.approve}
                  onPress={() => decide.mutate({ leaveId: l.id, approve: true }, { onError })}
                />
                <Button label={t('leave.reject')} variant="tertiary" onPress={() => setRejecting(l)} />
              </View>
            ) : null}
            {!owner &&
            active &&
            (l.status === 'pending' || (l.status === 'approved' && l.startDate > today)) ? (
              <Button label={t('leave.cancel')} variant="tertiary" onPress={() => setCancelling(l)} />
            ) : null}
          </View>
        ))
      )}
      {!owner && active ? (
        <Button
          label={t('leave.request')}
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/helper/house/[employmentId]/request-leave',
              params: { employmentId: e.employmentId },
            })
          }
        />
      ) : null}

      <Sheet visible={!!rejecting} onClose={() => setRejecting(null)} closeLabel={t('common.cancel')}>
        <Text variant="title">{t('leave.rejectTitle')}</Text>
        <Text variant="body" muted>
          {rejecting ? formatRange(rejecting.startDate, rejecting.endDate) : ''}
        </Text>
        <Input
          label={t('leave.rejectReason')}
          hint={t('leave.rejectHint', { name: e.counterpartName })}
          value={reply}
          onChangeText={setReply}
          maxLength={300}
          multiline
        />
        <Button
          label={t('leave.reject')}
          variant="danger"
          loading={decide.isPending}
          onPress={() =>
            rejecting &&
            decide.mutate(
              { leaveId: rejecting.id, approve: false, note: reply },
              {
                onSuccess: () => {
                  setRejecting(null);
                  setReply('');
                },
                onError,
              },
            )
          }
        />
        <Button label={t('common.back')} variant="tertiary" onPress={() => setRejecting(null)} />
      </Sheet>
      <ConfirmSheet
        visible={!!cancelling}
        title={t('leave.cancelTitle')}
        body={cancelling ? formatRange(cancelling.startDate, cancelling.endDate) : undefined}
        confirmLabel={t('leave.cancel')}
        cancelLabel={t('common.back')}
        destructive
        loading={cancel.isPending}
        onCancel={() => setCancelling(null)}
        onConfirm={() =>
          cancelling && cancel.mutate(cancelling.id, { onSuccess: () => setCancelling(null), onError })
        }
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  item: { gap: space.xs, paddingTop: space.sm },
  actions: { gap: space.sm, marginTop: space.xs },
});
