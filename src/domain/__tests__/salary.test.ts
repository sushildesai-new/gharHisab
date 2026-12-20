/**
 * Test cases T1–T25 from claude-docs/plan-v1.md §8.
 * Default: ₹5,000/month, Sunday off, employed since well before the month, month already over.
 */
import { calculateMonth, combineSummaries, divRound, type SalaryInput } from '../salary';
import type { AgreementVersion, AttendanceException, PaymentRecord } from '../types';

const RS = (rupees: number) => Math.round(rupees * 100);

const v1: AgreementVersion = {
  id: 'v1',
  monthlySalaryPaise: RS(5000),
  weeklyOffDays: [0],
  effectiveFrom: '2026-01-01',
};

let seq = 0;
const absent = (date: string, state: AttendanceException['state'] = 'recorded'): AttendanceException => ({
  id: `e${++seq}`,
  date,
  kind: 'absent',
  state,
});
const leave = (date: string): AttendanceException => ({
  id: `e${++seq}`,
  date,
  kind: 'leave',
  state: 'recorded',
});
const ownerOff = (date: string): AttendanceException => ({
  id: `e${++seq}`,
  date,
  kind: 'owner_day_off',
  state: 'recorded',
});
const paid = (rupees: number, status: PaymentRecord['status'] = 'recorded'): PaymentRecord => ({
  id: `p${++seq}`,
  amountPaise: RS(rupees),
  status,
});

function run(overrides: Partial<SalaryInput> & { month: string }) {
  return calculateMonth({
    today: '2030-01-01',
    employment: { startDate: '2026-01-01', endDate: null },
    agreements: [v1],
    exceptions: [],
    payments: [],
    ...overrides,
  });
}

/** Every scheduled (non-Sunday) date of a month. */
function workdays(month: string) {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out: string[] = [];
  for (let d = 1; d <= n; d++) {
    const date = `${month}-${String(d).padStart(2, '0')}`;
    if (new Date(`${date}T00:00:00Z`).getUTCDay() !== 0) out.push(date);
  }
  return out;
}

describe('full month with no absences pays exactly the agreed salary', () => {
  test.each([
    ['T1 Jul (31 days)', '2027-07'],
    ['T2 Jun (30 days)', '2027-06'],
    ['T3 Feb 2027 (28 days)', '2027-02'],
    ['T4 Feb 2028 (29 days)', '2028-02'],
  ])('%s', (_label, month) => {
    const s = run({ month });
    expect(s.payablePaise).toBe(RS(5000));
    expect(s.expectedPaise).toBe(RS(5000));
    expect(s.deductionsPaise).toBe(0);
    expect(s.pendingPaise).toBe(RS(5000));
  });

  test('T25 odd salary ₹4,999 in July loses no paise', () => {
    const s = run({ month: '2027-07', agreements: [{ ...v1, monthlySalaryPaise: RS(4999) }] });
    expect(s.payablePaise).toBe(RS(4999));
  });

  test('awkward salary ₹3,333.33 is exact in every month length', () => {
    for (const month of ['2027-02', '2028-02', '2027-06', '2027-07']) {
      const s = run({ month, agreements: [{ ...v1, monthlySalaryPaise: 333333 }] });
      expect(s.payablePaise).toBe(333333);
    }
  });
});

describe('absences deduct salary ÷ days in that month', () => {
  test('T5 July, 1 absence → ₹4,838.71', () => {
    const s = run({ month: '2027-07', exceptions: [absent('2027-07-12')] });
    expect(s.deductionsPaise).toBe(RS(161.29));
    expect(s.payablePaise).toBe(RS(4838.71));
    expect(s.confirmedAbsenceDays).toBe(1);
  });

  test('T6 June, 1 absence → ₹4,833.33', () => {
    expect(run({ month: '2027-06', exceptions: [absent('2027-06-08')] }).payablePaise).toBe(RS(4833.33));
  });

  test('T7 Feb 2027, 1 absence → ₹4,821.43', () => {
    expect(run({ month: '2027-02', exceptions: [absent('2027-02-02')] }).payablePaise).toBe(RS(4821.43));
  });

  test('T8 July, 3 absences → ₹4,516.13', () => {
    const s = run({
      month: '2027-07',
      exceptions: [absent('2027-07-12'), absent('2027-07-13'), absent('2027-07-14')],
    });
    expect(s.payablePaise).toBe(RS(4516.13));
  });

  test('T9 Jul 2027, absent every scheduled workday → only the 4 Sundays are paid (₹645.16)', () => {
    const days = workdays('2027-07');
    expect(days).toHaveLength(27);
    const s = run({ month: '2027-07', exceptions: days.map((d) => absent(d)) });
    expect(s.payablePaise).toBe(RS(645.16));
    expect(s.payablePaise).toBeGreaterThanOrEqual(0);
  });

  test('T10 an absence on the weekly off is not deducted', () => {
    const s = run({ month: '2027-07', exceptions: [absent('2027-07-04')] }); // Sunday
    expect(s.payablePaise).toBe(RS(5000));
    expect(s.days[3].status).toBe('weekly_off');
  });

  test('a voided absence is not deducted', () => {
    expect(run({ month: '2027-07', exceptions: [absent('2027-07-12', 'voided')] }).payablePaise).toBe(
      RS(5000),
    );
  });
});

describe('paid days', () => {
  test('T11 owner away for 10 days → full salary', () => {
    const dates = workdays('2027-07').slice(0, 10);
    const s = run({ month: '2027-07', exceptions: dates.map(ownerOff) });
    expect(s.payablePaise).toBe(RS(5000));
    expect(s.ownerDaysOff).toBe(10);
  });

  test('T12 3 days of approved leave → full salary', () => {
    const s = run({
      month: '2027-07',
      exceptions: [leave('2027-07-12'), leave('2027-07-13'), leave('2027-07-14')],
    });
    expect(s.payablePaise).toBe(RS(5000));
    expect(s.leaveDays).toBe(3);
  });

  test('T13 leave Sat–Mon counts 2 leave days, Sunday stays weekly off', () => {
    const s = run({
      month: '2027-07',
      exceptions: [leave('2027-07-10'), leave('2027-07-11'), leave('2027-07-12')],
    });
    expect(s.leaveDays).toBe(2);
    expect(s.days[10].status).toBe('weekly_off');
    expect(s.payablePaise).toBe(RS(5000));
  });
});

describe('absences under review', () => {
  test('T14 under review: not deducted, shown as provisional', () => {
    const s = run({ month: '2027-07', exceptions: [absent('2027-07-12', 'disputed')] });
    expect(s.payablePaise).toBe(RS(5000));
    expect(s.provisionalPaise).toBe(RS(161.29));
    expect(s.underReviewDays).toBe(1);
  });

  test('T15 resolved present → full salary', () => {
    const s = run({ month: '2027-07', exceptions: [absent('2027-07-12', 'resolved_present')] });
    expect(s.payablePaise).toBe(RS(5000));
    expect(s.provisionalPaise).toBe(0);
  });

  test('T16 resolved absent → deducted', () => {
    expect(
      run({ month: '2027-07', exceptions: [absent('2027-07-12', 'resolved_absent')] }).payablePaise,
    ).toBe(RS(4838.71));
  });
});

describe('mid-month joining, leaving and salary changes', () => {
  test('T17 start 16 Jul → 16 days → ₹2,580.65', () => {
    const s = run({
      month: '2027-07',
      employment: { startDate: '2027-07-16', endDate: null },
      agreements: [{ ...v1, effectiveFrom: '2027-07-16' }],
    });
    expect(s.activeDays).toBe(16);
    expect(s.payablePaise).toBe(RS(2580.65));
    expect(s.days[14].status).toBe('not_employed');
  });

  test('T18 end 10 Jun → 10 days → ₹1,666.67', () => {
    const s = run({ month: '2027-06', employment: { startDate: '2026-01-01', endDate: '2027-06-10' } });
    expect(s.activeDays).toBe(10);
    expect(s.payablePaise).toBe(RS(1666.67));
  });

  const raise: AgreementVersion = {
    id: 'v2',
    monthlySalaryPaise: RS(6000),
    weeklyOffDays: [0],
    effectiveFrom: '2027-07-16',
  };

  test('T19 ₹5,000 → ₹6,000 from 16 Jul → ₹5,516.13', () => {
    const s = run({ month: '2027-07', agreements: [v1, raise] });
    expect(s.payablePaise).toBe(RS(5516.13));
    expect(s.explanation.filter((l) => l.key === 'rate')).toHaveLength(2);
  });

  test('T20 absence after the raise uses the new rate (₹193.55)', () => {
    const s = run({ month: '2027-07', agreements: [v1, raise], exceptions: [absent('2027-07-20')] });
    expect(s.deductionsPaise).toBe(RS(193.55));
    expect(s.payablePaise).toBe(RS(5516.13) - RS(193.55));
  });

  test('a new weekly-off day applies only from the agreement date', () => {
    const satOff: AgreementVersion = { ...v1, id: 'v2', weeklyOffDays: [0, 6], effectiveFrom: '2027-07-16' };
    const s = run({
      month: '2027-07',
      agreements: [v1, satOff],
      exceptions: [absent('2027-07-10'), absent('2027-07-17')],
    });
    // 10 Jul (Sat) is still a workday under v1, so it is deducted; 17 Jul (Sat) is now off.
    expect(s.confirmedAbsenceDays).toBe(1);
  });
});

describe('payments', () => {
  test('T21 paid ₹3,000 → pending ₹2,000', () => {
    const s = run({ month: '2027-07', payments: [paid(3000)] });
    expect(s.paidPaise).toBe(RS(3000));
    expect(s.pendingPaise).toBe(RS(2000));
    expect(s.payablePaise).toBe(RS(5000)); // paying does not change what was earned
  });

  test('T22 paid ₹5,200 → overpaid ₹200, carried into next month', () => {
    const july = run({ month: '2027-07', payments: [paid(5200)] });
    expect(july.pendingPaise).toBe(0);
    expect(july.overpaidPaise).toBe(RS(200));
    const aug = run({ month: '2027-08', creditFromPreviousPaise: july.overpaidPaise });
    expect(aug.pendingPaise).toBe(RS(4800));
  });

  test('a reversed payment is not counted', () => {
    expect(run({ month: '2027-07', payments: [paid(3000, 'reversed')] }).pendingPaise).toBe(RS(5000));
  });
});

describe('earned so far', () => {
  test('T23 on 10 Jul with no absences → ₹1,612.90', () => {
    const s = run({ month: '2027-07', today: '2027-07-10' });
    expect(s.earnedToDatePaise).toBe(RS(1612.9));
    expect(s.days[10].isFuture).toBe(true);
  });

  test('T24 on 31 Jul, earned so far equals payable', () => {
    const s = run({ month: '2027-07', today: '2027-07-31', exceptions: [absent('2027-07-12')] });
    expect(s.earnedToDatePaise).toBe(s.payablePaise);
  });

  test('before the month starts, nothing is earned yet', () => {
    expect(run({ month: '2027-07', today: '2027-06-30' }).earnedToDatePaise).toBe(0);
  });
});

describe('combined totals', () => {
  test('a helper with two houses', () => {
    const a = run({ month: '2027-07', exceptions: [absent('2027-07-12')] });
    const b = run({
      month: '2027-07',
      agreements: [{ ...v1, monthlySalaryPaise: RS(3000) }],
      payments: [paid(3500)],
    });
    const total = combineSummaries([a, b]);
    expect(total.expectedPaise).toBe(RS(8000));
    expect(total.payablePaise).toBe(RS(4838.71) + RS(3000));
    expect(total.pendingPaise).toBe(RS(4838.71)); // house B's overpayment does not cancel house A's dues
    expect(total.overpaidPaise).toBe(RS(500));
  });
});

describe('guards', () => {
  test('divRound rounds half up', () => {
    expect(divRound(5, 2)).toBe(3);
    expect(divRound(4, 3)).toBe(1);
    expect(divRound(500000, 31)).toBe(16129);
  });

  test('rejects fractional paise', () => {
    expect(() => run({ month: '2027-07', agreements: [{ ...v1, monthlySalaryPaise: 100.5 }] })).toThrow();
  });
});

describe('bonuses and advances (P4)', () => {
  it('a bonus raises the month and appears as its own line', () => {
    const s = run({ month: '2027-08', bonuses: [{ id: 'b1', amountPaise: RS(500), note: 'Diwali' }] });
    expect(s.bonusPaise).toBe(RS(500));
    expect(s.payablePaise).toBe(RS(5500));
    expect(s.explanation).toContainEqual({ key: 'bonus', amountPaise: RS(500), note: 'Diwali' });
  });
  it('an advance counts as paid and is reported separately (same as the server test)', () => {
    const s = run({
      month: '2027-07',
      payments: [
        { id: 'a', amountPaise: RS(2000), status: 'recorded', kind: 'advance' },
        { id: 'b', amountPaise: RS(1000), status: 'recorded', kind: 'salary' },
      ],
    });
    expect(s.paidPaise).toBe(RS(3000));
    expect(s.advancePaise).toBe(RS(2000));
    expect(s.pendingPaise).toBe(RS(2000));
  });
  it('a reversed advance does not count', () => {
    const s = run({
      month: '2027-07',
      payments: [{ id: 'a', amountPaise: RS(2000), status: 'reversed', kind: 'advance' }],
    });
    expect(s.paidPaise).toBe(0);
    expect(s.advancePaise).toBe(0);
  });
  it('bonus + advance + credit together: ₹5,000 + ₹500 − ₹2,000 − ₹200 credit = ₹3,300', () => {
    const s = run({
      month: '2027-08',
      bonuses: [{ id: 'b1', amountPaise: RS(500), note: 'Festival' }],
      payments: [{ id: 'a', amountPaise: RS(2000), status: 'recorded', kind: 'advance' }],
      creditFromPreviousPaise: RS(200),
    });
    expect(s.pendingPaise).toBe(RS(3300));
  });
});
