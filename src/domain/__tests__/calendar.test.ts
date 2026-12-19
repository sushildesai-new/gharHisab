import { countLeaveDays, datesBetween, describeMonth } from '../calendar';
import type { AgreementVersion } from '../types';

const v1: AgreementVersion = {
  id: 'v1',
  monthlySalaryPaise: 500000,
  weeklyOffDays: [0],
  effectiveFrom: '2026-12-01',
};
const employment = { startDate: '2026-12-01', endDate: null };

describe('datesBetween', () => {
  it('includes both ends and crosses months', () => {
    expect(datesBetween('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });
  it('is empty when the end is before the start', () => {
    expect(datesBetween('2026-12-05', '2026-12-04')).toEqual([]);
  });
});

describe('countLeaveDays (rule D4)', () => {
  it('skips the weekly off inside a week of leave', () => {
    // Mon 21 Dec – Sun 27 Dec 2026: six workdays, Sunday off
    expect(countLeaveDays({ start: '2026-12-21', end: '2026-12-27', employment, agreements: [v1] })).toBe(6);
  });
  it('is zero for leave on only the weekly off', () => {
    expect(countLeaveDays({ start: '2026-12-27', end: '2026-12-27', employment, agreements: [v1] })).toBe(0);
  });
  it('uses the weekly off of the agreement in force each day', () => {
    const v2: AgreementVersion = { ...v1, id: 'v2', weeklyOffDays: [0, 6], effectiveFrom: '2027-01-01' };
    // Thu 31 Dec – Sun 3 Jan: Thu (v1), Fri (v2), Sat off (v2), Sun off
    expect(countLeaveDays({ start: '2026-12-31', end: '2027-01-03', employment, agreements: [v1, v2] })).toBe(
      2,
    );
  });
  it('ignores days before the employment starts', () => {
    expect(countLeaveDays({ start: '2026-11-28', end: '2026-12-01', employment, agreements: [v1] })).toBe(1);
  });
});

describe('describeMonth with leave', () => {
  it('shows leave on workdays and keeps the weekly off as weekly off', () => {
    const days = describeMonth({
      month: '2026-12',
      today: '2026-12-20',
      employment,
      agreements: [v1],
      exceptions: [
        { id: 'l1', date: '2026-12-26', kind: 'leave', state: 'recorded' },
        { id: 'l2', date: '2026-12-27', kind: 'leave', state: 'recorded' },
      ],
    });
    expect(days.find((d) => d.date === '2026-12-26')?.status).toBe('leave');
    expect(days.find((d) => d.date === '2026-12-27')?.status).toBe('weekly_off');
  });
});
