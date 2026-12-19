import { format, parseISO } from 'date-fns';
import type { TFunction } from 'i18next';

import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';

import type { WorkType } from './api';

export const WORK_TYPES: WorkType[] = ['cleaning', 'cooking', 'childcare', 'elder_care', 'other'];
/** Monday first, the way people read a week. */
export const WEEK_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

/** Translation key part for a weekday number (0 = Sunday). */
export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function workTypeLabel(t: TFunction, workType: WorkType, other?: string | null): string {
  return workType === 'other' && other ? other : t(`workType.${workType}`);
}

export function weeklyOffLabel(t: TFunction, days: readonly Weekday[]): string {
  if (days.length === 0) return t('agreement.noWeeklyOff');
  return WEEK_ORDER.filter((d) => days.includes(d))
    .map((d) => t(`weekdayLong.${DAY_KEYS[d]}`))
    .join(', ');
}

export function formatDay(date: ISODate): string {
  return format(parseISO(date), 'd MMM yyyy');
}

/** "5th" style ordinal for the pay-by day. */
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
