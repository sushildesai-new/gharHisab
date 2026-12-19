/**
 * MOCK DATA, for the component preview screen only. Never import this from feature code.
 */
import { calculateMonth } from '@/domain/salary';

export const sampleSummary = calculateMonth({
  month: '2027-07',
  today: '2027-07-20',
  employment: { startDate: '2026-01-01', endDate: null },
  agreements: [{ id: 'sample', monthlySalaryPaise: 500000, weeklyOffDays: [0], effectiveFrom: '2026-01-01' }],
  exceptions: [
    { id: 'a', date: '2027-07-06', kind: 'absent', state: 'recorded' },
    { id: 'b', date: '2027-07-13', kind: 'absent', state: 'disputed' },
    { id: 'c', date: '2027-07-15', kind: 'leave', state: 'recorded' },
  ],
  payments: [{ id: 'p', amountPaise: 200000, status: 'recorded' }],
});
