import { useMemo } from 'react';

import { toEngineVersions } from '@/domain/agreements';
import { describeMonth, type DayInfo, type DayStatus } from '@/domain/calendar';
import type { ISOMonth } from '@/domain/dates';
import { calculateMonth } from '@/domain/salary';
import { useAgreements } from '@/features/agreements/api';
import type { MyEmployment } from '@/features/employment/api';
import { todayIST } from '@/lib/today';

import { useMonthExceptions, type ExceptionRecord } from './api';

export type MonthDay = DayInfo & { record: ExceptionRecord | null };

/**
 * One month of one employment, day by day, worked out on the phone from the accepted
 * agreements and the recorded exceptions (display only: the server stays the source of truth).
 */
export function useMonthView(employment: MyEmployment | undefined, month: ISOMonth) {
  const agreements = useAgreements(employment?.employmentId);
  const exceptions = useMonthExceptions(employment?.employmentId, month);
  const today = todayIST();

  const view = useMemo(() => {
    if (!employment || !agreements.data || !exceptions.data) return undefined;
    const versions = toEngineVersions(agreements.data);
    const period = { startDate: employment.startDate, endDate: employment.endDate };
    const byId = new Map(exceptions.data.map((x) => [x.id, x]));
    const days: MonthDay[] = describeMonth({
      month,
      today,
      employment: period,
      agreements: versions,
      exceptions: exceptions.data,
    }).map((d) => ({ ...d, record: d.exception ? (byId.get(d.exception.id) ?? null) : null }));
    const counts = days.reduce<Partial<Record<DayStatus, number>>>(
      (m, d) => ({ ...m, [d.status]: (m[d.status] ?? 0) + 1 }),
      {},
    );
    const salary = versions.length
      ? calculateMonth({
          month,
          today,
          employment: period,
          agreements: versions,
          exceptions: exceptions.data,
          payments: [],
        })
      : null;
    return { days, counts, salary };
  }, [employment, agreements.data, exceptions.data, month, today]);

  return {
    view,
    today,
    isPending: agreements.isPending || exceptions.isPending,
    isError: agreements.isError || exceptions.isError,
    refetch: () => Promise.all([agreements.refetch(), exceptions.refetch()]),
  };
}
