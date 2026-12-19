import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Card, ListRow, StatusPill, type PillKind } from '@/components/ui';
import type { AgreementRecord, AgreementTimeline } from '@/domain/agreements';
import { formatDay, weeklyOffLabel } from '@/features/employment/format';
import { formatINR } from '@/lib/currency';
import { space } from '@/theme/tokens';

type Label = 'current' | 'upcoming' | 'past' | 'waiting' | 'declined' | 'withdrawn' | 'replaced';

function labelFor(r: AgreementRecord, tl: AgreementTimeline): Label {
  if (r.status === 'proposed') return 'waiting';
  if (r.status === 'declined') return 'declined';
  if (r.status === 'withdrawn') return 'withdrawn';
  if (r.status === 'superseded') return 'replaced';
  if (r.id === tl.current?.id) return 'current';
  if (tl.upcoming.some((u) => u.id === r.id)) return 'upcoming';
  return 'past';
}

const pill: Record<Label, PillKind> = {
  current: 'working',
  upcoming: 'leave',
  past: 'not_employed',
  waiting: 'pending',
  declined: 'absent',
  withdrawn: 'not_employed',
  replaced: 'not_employed',
};

/** Every version, newest first, with what happened to it. Nothing is ever deleted. */
export function AgreementHistory({ timeline }: { timeline: AgreementTimeline }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.list}>
      {timeline.history.map((r) => {
        const label = labelFor(r, timeline);
        return (
          <ListRow
            key={r.id}
            title={`${formatINR(r.monthlySalaryPaise, { hidePaiseIfWhole: true })} · ${t('agreementChange.from', { date: formatDay(r.effectiveFrom) })}`}
            subtitle={`${t('agreementChange.version', { n: r.version })} · ${t('agreement.weeklyOff')}: ${weeklyOffLabel(t, r.weeklyOffDays)}`}
            trailing={<StatusPill kind={pill[label]} label={t(`agreementChange.status.${label}`)} />}
          />
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({ list: { gap: 0, paddingVertical: space.xs } });
