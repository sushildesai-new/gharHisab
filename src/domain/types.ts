import type { ISODate } from './dates';

/** Money is always an integer number of paise (₹1 = 100 paise). */
export type Paise = number;

/** 0 = Sunday … 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface EmploymentPeriod {
  startDate: ISODate;
  /** Last working day, inclusive. `null` while the employment is ongoing. */
  endDate: ISODate | null;
}

/** An agreement version the helper has accepted. Proposed/declined versions are never passed in. */
export interface AgreementVersion {
  id: string;
  monthlySalaryPaise: Paise;
  weeklyOffDays: Weekday[];
  effectiveFrom: ISODate;
}

export type ExceptionKind = 'absent' | 'owner_day_off' | 'leave';
export type ExceptionState = 'recorded' | 'disputed' | 'resolved_absent' | 'resolved_present' | 'voided';

export interface AttendanceException {
  id: string;
  date: ISODate;
  kind: ExceptionKind;
  state: ExceptionState;
}

export interface PaymentRecord {
  id: string;
  amountPaise: Paise;
  status: 'recorded' | 'reversed';
  /** An advance is paid before the month's salary is due. It counts like any payment. */
  kind?: 'salary' | 'advance';
}

/** An extra amount the owner adds to one month (e.g. a festival bonus). */
export interface BonusRecord {
  id: string;
  amountPaise: Paise;
  note: string;
}
