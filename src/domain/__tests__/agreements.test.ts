import { buildTimeline, changedFields, toEngineVersions, type AgreementRecord } from '../agreements';
import { calculateMonth } from '../salary';

const rec = (over: Partial<AgreementRecord> & Pick<AgreementRecord, 'id' | 'version'>): AgreementRecord => ({
  status: 'active',
  effectiveFrom: '2027-07-01',
  monthlySalaryPaise: 500000,
  weeklyOffDays: [0],
  paymentDueDay: 5,
  createdAt: '2027-07-01T00:00:00Z',
  ...over,
});

const v1 = rec({ id: 'v1', version: 1 });
const v2 = rec({ id: 'v2', version: 2, effectiveFrom: '2027-08-01', monthlySalaryPaise: 600000 });
const v3 = rec({
  id: 'v3',
  version: 3,
  status: 'proposed',
  effectiveFrom: '2027-09-01',
  monthlySalaryPaise: 650000,
});
const v4 = rec({ id: 'v4', version: 4, status: 'declined', effectiveFrom: '2027-09-01' });

describe('buildTimeline', () => {
  test('current, upcoming and pending', () => {
    const t = buildTimeline([v1, v2, v3, v4], '2027-07-20');
    expect(t.current?.id).toBe('v1');
    expect(t.upcoming.map((r) => r.id)).toEqual(['v2']);
    expect(t.pending?.id).toBe('v3');
    expect(t.history.map((r) => r.id)).toEqual(['v4', 'v3', 'v2', 'v1']);
  });

  test('on the change date the new terms are current', () => {
    const t = buildTimeline([v1, v2], '2027-08-01');
    expect(t.current?.id).toBe('v2');
    expect(t.upcoming).toEqual([]);
  });

  test('before the employment starts, the first terms are current', () => {
    const t = buildTimeline([v1], '2027-06-15');
    expect(t.current?.id).toBe('v1');
    expect(t.upcoming).toEqual([]);
  });

  test('a proposed version 1 (unanswered invitation) is not a pending change', () => {
    const t = buildTimeline([rec({ id: 'p', version: 1, status: 'proposed' })], '2027-07-20');
    expect(t.pending).toBeNull();
    expect(t.current).toBeNull();
  });
});

test('only accepted versions reach the salary engine, and a change applies from its date', () => {
  const versions = toEngineVersions([v1, v2, v3, v4]);
  expect(versions.map((v) => v.id)).toEqual(['v1', 'v2']);
  const monthOf = (month: string) =>
    calculateMonth({
      month,
      today: '2027-12-31',
      employment: { startDate: '2027-07-01', endDate: null },
      agreements: versions,
      exceptions: [],
      payments: [],
    });
  const july = monthOf('2027-07');
  const aug = monthOf('2027-08');
  expect(july.payablePaise).toBe(500000);
  expect(aug.payablePaise).toBe(600000);
});

test('changedFields', () => {
  expect(changedFields(v1, v2)).toEqual(['monthlySalaryPaise']);
  expect(changedFields(v1, { ...v1, weeklyOffDays: [0, 6] })).toEqual(['weeklyOffDays']);
  expect(changedFields(v1, { ...v1, weeklyOffDays: [0] })).toEqual([]);
  expect(changedFields(v1, { ...v1, paymentDueDay: 7, monthlySalaryPaise: 1 })).toEqual([
    'monthlySalaryPaise',
    'paymentDueDay',
  ]);
});
