/**
 * Agreement timeline (rule D6). Every accepted version applies from its effective date until the
 * next accepted version starts. A proposal applies only after the helper accepts it.
 */
import { compareDates, type ISODate } from './dates';
import type { AgreementVersion, Paise, Weekday } from './types';

export type AgreementStatus = 'proposed' | 'active' | 'superseded' | 'declined' | 'withdrawn';

export interface AgreementRecord {
  id: string;
  version: number;
  status: AgreementStatus;
  effectiveFrom: ISODate;
  monthlySalaryPaise: Paise;
  weeklyOffDays: Weekday[];
  paymentDueDay: number;
  createdAt: string;
}

export interface AgreementTimeline {
  /** Terms in force today, or the first terms if the employment has not started yet. */
  current: AgreementRecord | null;
  /** Accepted changes that start after today. */
  upcoming: AgreementRecord[];
  /** A change waiting for the helper's answer (version 2+). */
  pending: AgreementRecord | null;
  /** Every version, newest first. */
  history: AgreementRecord[];
}

const byDateAsc = (a: AgreementRecord, b: AgreementRecord) =>
  compareDates(a.effectiveFrom, b.effectiveFrom) || a.version - b.version;

export function buildTimeline(records: readonly AgreementRecord[], today: ISODate): AgreementTimeline {
  const active = records.filter((r) => r.status === 'active').sort(byDateAsc);
  const started = active.filter((r) => compareDates(r.effectiveFrom, today) <= 0);
  const current = started.at(-1) ?? active[0] ?? null;
  return {
    current,
    upcoming: active.filter((r) => r !== current && compareDates(r.effectiveFrom, today) > 0),
    pending: records.find((r) => r.status === 'proposed' && r.version > 1) ?? null,
    history: [...records].sort((a, b) => b.version - a.version),
  };
}

/** The accepted versions in the shape the salary engine takes. */
export function toEngineVersions(records: readonly AgreementRecord[]): AgreementVersion[] {
  return records
    .filter((r) => r.status === 'active')
    .map((r) => ({
      id: r.id,
      monthlySalaryPaise: r.monthlySalaryPaise,
      weeklyOffDays: r.weeklyOffDays,
      effectiveFrom: r.effectiveFrom,
    }));
}

export type TermsField = 'monthlySalaryPaise' | 'weeklyOffDays' | 'paymentDueDay';

/** Which terms differ between two versions. */
export function changedFields(
  before: Pick<AgreementRecord, TermsField>,
  after: Pick<AgreementRecord, TermsField>,
): TermsField[] {
  const out: TermsField[] = [];
  if (before.monthlySalaryPaise !== after.monthlySalaryPaise) out.push('monthlySalaryPaise');
  const a = [...before.weeklyOffDays].sort().join(',');
  const b = [...after.weeklyOffDays].sort().join(',');
  if (a !== b) out.push('weeklyOffDays');
  if (before.paymentDueDay !== after.paymentDueDay) out.push('paymentDueDay');
  return out;
}
