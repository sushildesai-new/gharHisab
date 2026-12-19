import { compareDates, datesOfMonth, dayOfWeek, type ISODate, type ISOMonth } from './dates';
import type { AgreementVersion, AttendanceException, EmploymentPeriod } from './types';

/**
 * What a single day means for one employment.
 *
 * - `not_employed`  outside the employment dates (or before the first accepted agreement)
 * - `weekly_off`    agreed weekly off. Paid. Wins over leave (rule D4)
 * - `working`       scheduled workday, assumed present (including resolved-present)
 * - `absent`        absence recorded by the owner, or kept after a concern. Deducted
 * - `under_review`  absence the helper raised a concern about. Not deducted yet
 * - `leave`         approved leave. Paid (rule D1)
 * - `owner_day_off` owner did not need work that day. Paid
 */
export type DayStatus =
  'not_employed' | 'weekly_off' | 'working' | 'absent' | 'under_review' | 'leave' | 'owner_day_off';

export interface DayInfo {
  date: ISODate;
  status: DayStatus;
  /** The agreement in force that day, if employed. */
  agreement: AgreementVersion | null;
  /** The non-voided exception on this day, if any (kept even when it does not change the status). */
  exception: AttendanceException | null;
  isFuture: boolean;
}

/** The accepted agreement in force on `date`: the latest version whose effectiveFrom ≤ date. */
export function agreementOn(agreements: readonly AgreementVersion[], date: ISODate): AgreementVersion | null {
  let found: AgreementVersion | null = null;
  for (const a of agreements) {
    if (compareDates(a.effectiveFrom, date) <= 0) {
      if (!found || compareDates(a.effectiveFrom, found.effectiveFrom) > 0) found = a;
    }
  }
  return found;
}

export function isEmployedOn(employment: EmploymentPeriod, date: ISODate): boolean {
  if (compareDates(date, employment.startDate) < 0) return false;
  if (employment.endDate && compareDates(date, employment.endDate) > 0) return false;
  return true;
}

function statusFromException(exception: AttendanceException): DayStatus {
  switch (exception.kind) {
    case 'leave':
      return 'leave';
    case 'owner_day_off':
      return 'owner_day_off';
    case 'absent':
      switch (exception.state) {
        case 'recorded':
        case 'resolved_absent':
          return 'absent';
        case 'disputed':
          return 'under_review';
        case 'resolved_present':
        case 'voided':
          return 'working';
      }
  }
}

export function describeDay(args: {
  date: ISODate;
  today: ISODate;
  employment: EmploymentPeriod;
  agreements: readonly AgreementVersion[];
  exception: AttendanceException | null;
}): DayInfo {
  const { date, today, employment, agreements } = args;
  const exception = args.exception && args.exception.state !== 'voided' ? args.exception : null;
  const isFuture = compareDates(date, today) > 0;
  const agreement = isEmployedOn(employment, date) ? agreementOn(agreements, date) : null;

  let status: DayStatus;
  if (!agreement) status = 'not_employed';
  else if ((agreement.weeklyOffDays as readonly number[]).includes(dayOfWeek(date))) status = 'weekly_off';
  else if (exception) status = statusFromException(exception);
  else status = 'working';

  return { date, status, agreement, exception, isFuture };
}

/** Day-by-day view of a month. If one date has several exceptions, the latest one in the list wins. */
export function describeMonth(args: {
  month: ISOMonth;
  today: ISODate;
  employment: EmploymentPeriod;
  agreements: readonly AgreementVersion[];
  exceptions: readonly AttendanceException[];
}): DayInfo[] {
  const byDate = new Map<ISODate, AttendanceException>();
  for (const e of args.exceptions) {
    if (e.state !== 'voided') byDate.set(e.date, e);
  }
  return datesOfMonth(args.month).map((date) =>
    describeDay({
      date,
      today: args.today,
      employment: args.employment,
      agreements: args.agreements,
      exception: byDate.get(date) ?? null,
    }),
  );
}

/** Every date from `start` to `end`, inclusive. */
export function datesBetween(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  const d = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (d <= last) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/**
 * How many days of a leave request count as leave (rule D4): scheduled workdays only.
 * Weekly offs and days outside the employment are not leave days.
 */
export function countLeaveDays(args: {
  start: ISODate;
  end: ISODate;
  employment: EmploymentPeriod;
  agreements: readonly AgreementVersion[];
}): number {
  if (compareDates(args.end, args.start) < 0) return 0;
  return datesBetween(args.start, args.end).filter((date) => {
    if (!isEmployedOn(args.employment, date)) return false;
    const a = agreementOn(args.agreements, date);
    return !!a && !(a.weeklyOffDays as readonly number[]).includes(dayOfWeek(date));
  }).length;
}
