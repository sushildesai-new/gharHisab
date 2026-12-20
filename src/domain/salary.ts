/**
 * Salary engine: the only place where salary amounts are calculated.
 * Owner screens, helper screens and the server all use this module.
 *
 * Rules (claude-docs/plan-v1.md §1, §8):
 * - Day rate = monthly salary ÷ number of days in that month (D2). A full month
 *   with no absences pays exactly the agreed salary.
 * - Weekly offs, approved leave (D1), owner days off and resolved-present days are paid.
 * - Only absences that are recorded or kept after review are deducted.
 * - An absence under review is never deducted. It is reported as `provisionalPaise`.
 * - Joining or leaving mid-month pays only the days employed (D3).
 * - A salary change applies from its effective date, day by day.
 *
 * Arithmetic: every amount is Σ(salary of each day) ÷ N, divided only once and
 * rounded half-up to whole paise, so no paise are lost or created.
 */
import { compareDates, daysInMonth, parseMonth, type ISODate, type ISOMonth } from './dates';
import { describeMonth, type DayInfo } from './calendar';
import type {
  AgreementVersion,
  AttendanceException,
  BonusRecord,
  EmploymentPeriod,
  Paise,
  PaymentRecord,
} from './types';

export interface SalaryInput {
  month: ISOMonth;
  /** Today's date in India time. Decides "earned so far" and which days are in the future. */
  today: ISODate;
  employment: EmploymentPeriod;
  /** Accepted agreement versions only. */
  agreements: readonly AgreementVersion[];
  exceptions: readonly AttendanceException[];
  /** Payments recorded against this month. */
  payments: readonly PaymentRecord[];
  /** Active bonuses for this month. They raise the payable amount. */
  bonuses?: readonly BonusRecord[];
  /** Overpayment carried over from the previous month (≥ 0). */
  creditFromPreviousPaise?: Paise;
}

/** One line of the "how was this calculated" breakdown. Rendered through i18n. */
export type ExplanationLine =
  | { key: 'rate'; salaryPaise: Paise; daysInMonth: number; dayRatePaise: Paise; from: ISODate; to: ISODate }
  | { key: 'partialMonth'; activeDays: number; daysInMonth: number; expectedPaise: Paise }
  | { key: 'absence'; date: ISODate; amountPaise: Paise }
  | { key: 'underReview'; date: ISODate; amountPaise: Paise }
  | { key: 'bonus'; amountPaise: Paise; note: string }
  | { key: 'payable'; amountPaise: Paise }
  | { key: 'credit'; amountPaise: Paise }
  | { key: 'paid'; amountPaise: Paise }
  | { key: 'pending'; amountPaise: Paise }
  | { key: 'overpaid'; amountPaise: Paise };

export interface SalarySummary {
  month: ISOMonth;
  daysInMonth: number;
  /** Days in the month that fall inside the employment and have an agreement. */
  activeDays: number;
  /** The salary for this month before any absence deductions. */
  expectedPaise: Paise;
  /** Confirmed absence deductions. */
  deductionsPaise: Paise;
  confirmedAbsenceDays: number;
  /** Absences under review: shown, not deducted. */
  provisionalPaise: Paise;
  underReviewDays: number;
  /** Sum of this month's bonuses. */
  bonusPaise: Paise;
  /** expected − deductions + bonuses. */
  payablePaise: Paise;
  /** Earned up to and including today, after confirmed deductions up to today. */
  earnedToDatePaise: Paise;
  paidPaise: Paise;
  /** The part of `paidPaise` given as advances. */
  advancePaise: Paise;
  creditAppliedPaise: Paise;
  /** payable − paid − credit. Negative means overpaid. */
  balancePaise: Paise;
  /** max(balance, 0) */
  pendingPaise: Paise;
  /** max(−balance, 0). Carries into next month as credit. */
  overpaidPaise: Paise;
  leaveDays: number;
  ownerDaysOff: number;
  days: DayInfo[];
  explanation: ExplanationLine[];
}

/** Round numerator / denominator half-up, for non-negative integers. */
export function divRound(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator <= 0) {
    throw new Error('divRound needs safe integers and a positive denominator');
  }
  if (numerator < 0) return -divRound(-numerator, denominator);
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

function assertPaise(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer number of paise`);
  }
}

export function calculateMonth(input: SalaryInput): SalarySummary {
  const { year, month } = parseMonth(input.month);
  const N = daysInMonth(year, month);
  const credit = input.creditFromPreviousPaise ?? 0;
  assertPaise(credit, 'creditFromPreviousPaise');
  for (const a of input.agreements) assertPaise(a.monthlySalaryPaise, 'monthlySalaryPaise');
  for (const p of input.payments) assertPaise(p.amountPaise, 'payment amount');
  const bonuses = input.bonuses ?? [];
  for (const b of bonuses) assertPaise(b.amountPaise, 'bonus amount');

  const days = describeMonth({
    month: input.month,
    today: input.today,
    employment: input.employment,
    agreements: input.agreements,
    exceptions: input.exceptions,
  });

  // Sums of "salary units": a day is worth salary/N, so we add salaries and divide by N once at the end.
  let expectedUnits = 0;
  let deductionUnits = 0;
  let provisionalUnits = 0;
  let earnedUnitsToDate = 0;
  let deductionUnitsToDate = 0;
  let activeDays = 0;
  let confirmedAbsenceDays = 0;
  let underReviewDays = 0;
  let leaveDays = 0;
  let ownerDaysOff = 0;
  const explanation: ExplanationLine[] = [];
  const absenceLines: ExplanationLine[] = [];

  // Rate lines: one per run of consecutive days under the same agreement.
  let run: { agreement: AgreementVersion; from: ISODate; to: ISODate } | null = null;
  const flushRun = () => {
    if (!run) return;
    explanation.push({
      key: 'rate',
      salaryPaise: run.agreement.monthlySalaryPaise,
      daysInMonth: N,
      dayRatePaise: divRound(run.agreement.monthlySalaryPaise, N),
      from: run.from,
      to: run.to,
    });
    run = null;
  };

  for (const day of days) {
    const agreement = day.agreement;
    if (!agreement) {
      flushRun();
      continue;
    }
    if (run && run.agreement.id === agreement.id) run.to = day.date;
    else {
      flushRun();
      run = { agreement, from: day.date, to: day.date };
    }

    const units = agreement.monthlySalaryPaise;
    const upToToday = compareDates(day.date, input.today) <= 0;
    activeDays += 1;
    expectedUnits += units;
    if (upToToday) earnedUnitsToDate += units;

    switch (day.status) {
      case 'absent':
        confirmedAbsenceDays += 1;
        deductionUnits += units;
        if (upToToday) deductionUnitsToDate += units;
        absenceLines.push({ key: 'absence', date: day.date, amountPaise: divRound(units, N) });
        break;
      case 'under_review':
        underReviewDays += 1;
        provisionalUnits += units;
        absenceLines.push({ key: 'underReview', date: day.date, amountPaise: divRound(units, N) });
        break;
      case 'leave':
        leaveDays += 1;
        break;
      case 'owner_day_off':
        ownerDaysOff += 1;
        break;
      default:
        break;
    }
  }
  flushRun();

  const expectedPaise = divRound(expectedUnits, N);
  const deductionsPaise = divRound(deductionUnits, N);
  const bonusPaise = bonuses.reduce((sum, b) => sum + b.amountPaise, 0);
  const payablePaise = expectedPaise - deductionsPaise + bonusPaise;
  const earnedToDatePaise = divRound(earnedUnitsToDate, N) - divRound(deductionUnitsToDate, N) + bonusPaise;
  const provisionalPaise = divRound(provisionalUnits, N);
  const recorded = input.payments.filter((p) => p.status === 'recorded');
  const paidPaise = recorded.reduce((sum, p) => sum + p.amountPaise, 0);
  const advancePaise = recorded
    .filter((p) => p.kind === 'advance')
    .reduce((sum, p) => sum + p.amountPaise, 0);
  const balancePaise = payablePaise - paidPaise - credit;

  if (activeDays > 0 && activeDays < N) {
    explanation.push({ key: 'partialMonth', activeDays, daysInMonth: N, expectedPaise });
  }
  explanation.push(...absenceLines);
  for (const b of bonuses) explanation.push({ key: 'bonus', amountPaise: b.amountPaise, note: b.note });
  explanation.push({ key: 'payable', amountPaise: payablePaise });
  if (credit > 0) explanation.push({ key: 'credit', amountPaise: credit });
  if (paidPaise > 0) explanation.push({ key: 'paid', amountPaise: paidPaise });
  explanation.push(
    balancePaise >= 0
      ? { key: 'pending', amountPaise: balancePaise }
      : { key: 'overpaid', amountPaise: -balancePaise },
  );

  return {
    month: input.month,
    daysInMonth: N,
    activeDays,
    expectedPaise,
    deductionsPaise,
    confirmedAbsenceDays,
    provisionalPaise,
    underReviewDays,
    bonusPaise,
    payablePaise,
    earnedToDatePaise,
    paidPaise,
    advancePaise,
    creditAppliedPaise: credit,
    balancePaise,
    pendingPaise: Math.max(balancePaise, 0),
    overpaidPaise: Math.max(-balancePaise, 0),
    leaveDays,
    ownerDaysOff,
    days,
    explanation,
  };
}

/** Combined totals: a helper's total across houses, or an owner's household total. */
export interface CombinedTotals {
  expectedPaise: Paise;
  earnedToDatePaise: Paise;
  deductionsPaise: Paise;
  provisionalPaise: Paise;
  payablePaise: Paise;
  paidPaise: Paise;
  pendingPaise: Paise;
  overpaidPaise: Paise;
}

export function combineSummaries(summaries: readonly SalarySummary[]): CombinedTotals {
  const total: CombinedTotals = {
    expectedPaise: 0,
    earnedToDatePaise: 0,
    deductionsPaise: 0,
    provisionalPaise: 0,
    payablePaise: 0,
    paidPaise: 0,
    pendingPaise: 0,
    overpaidPaise: 0,
  };
  for (const s of summaries) {
    total.expectedPaise += s.expectedPaise;
    total.earnedToDatePaise += s.earnedToDatePaise;
    total.deductionsPaise += s.deductionsPaise;
    total.provisionalPaise += s.provisionalPaise;
    total.payablePaise += s.payablePaise;
    total.paidPaise += s.paidPaise;
    // Pending and overpaid are kept per house: one house's overpayment does not reduce another's dues.
    total.pendingPaise += s.pendingPaise;
    total.overpaidPaise += s.overpaidPaise;
  }
  return total;
}
