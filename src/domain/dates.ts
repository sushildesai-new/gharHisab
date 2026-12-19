/**
 * Calendar-date helpers for the domain layer.
 *
 * Everything here works on plain `YYYY-MM-DD` strings (a day in India time)
 * and never on Date objects in local time, so results do not depend on the
 * device's time zone. Pure TypeScript with no imports, so the same code can run in
 * the app, in tests and in Supabase Edge Functions.
 */

/** A calendar date, `YYYY-MM-DD`. */
export type ISODate = string;
/** A calendar month, `YYYY-MM`. */
export type ISOMonth = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;

export function parseDate(date: ISODate): { year: number; month: number; day: number } {
  const m = DATE_RE.exec(date);
  if (!m) throw new Error(`Invalid date: ${date}`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new Error(`Invalid date: ${date}`);
  }
  return { year, month, day };
}

export function parseMonth(month: ISOMonth): { year: number; month: number } {
  const m = MONTH_RE.exec(month);
  if (!m) throw new Error(`Invalid month: ${month}`);
  const result = { year: Number(m[1]), month: Number(m[2]) };
  if (result.month < 1 || result.month > 12) throw new Error(`Invalid month: ${month}`);
  return result;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export function formatDate(year: number, month: number, day: number): ISODate {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export function formatMonth(year: number, month: number): ISOMonth {
  return `${pad(year, 4)}-${pad(month)}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: ISODate): number {
  const { year, month, day } = parseDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** All dates of a month, in order. */
export function datesOfMonth(month: ISOMonth): ISODate[] {
  const { year, month: m } = parseMonth(month);
  const n = daysInMonth(year, m);
  return Array.from({ length: n }, (_, i) => formatDate(year, m, i + 1));
}

export function monthOf(date: ISODate): ISOMonth {
  return date.slice(0, 7);
}

export function addMonths(month: ISOMonth, delta: number): ISOMonth {
  const { year, month: m } = parseMonth(month);
  const index = year * 12 + (m - 1) + delta;
  return formatMonth(Math.floor(index / 12), (index % 12) + 1);
}

/** ISO strings of the same shape compare correctly as strings. */
export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
