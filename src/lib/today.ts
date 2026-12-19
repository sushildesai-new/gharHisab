import { addMonths, formatDate, type ISODate } from '@/domain/dates';

/** Today's date in India (Asia/Kolkata, UTC+5:30, no daylight saving), whatever the device's time zone. */
export function todayIST(now: Date = new Date()): ISODate {
  const ist = new Date(now.getTime() + 330 * 60_000);
  return formatDate(ist.getUTCFullYear(), ist.getUTCMonth() + 1, ist.getUTCDate());
}

export function firstOfMonth(date: ISODate): ISODate {
  return `${date.slice(0, 7)}-01`;
}

export function firstOfNextMonth(date: ISODate): ISODate {
  return `${addMonths(date.slice(0, 7), 1)}-01`;
}
