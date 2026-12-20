import { useMemo } from 'react';

import { toEngineVersions } from '@/domain/agreements';
import type { ISOMonth } from '@/domain/dates';
import { calculateMonth, type ExplanationLine } from '@/domain/salary';
import { useAgreements } from '@/features/agreements/api';
import { useMonthExceptions } from '@/features/attendance/api';
import type { MyEmployment } from '@/features/employment/api';
import { todayIST } from '@/lib/today';

import { useMonthRecords, useSalary } from './api';

/** Lines that explain *how* the month was worked out. Totals come from the server instead. */
const HOW: ExplanationLine['key'][] = ['rate', 'partialMonth', 'absence', 'underReview', 'bonus'];

/**
 * One month's statement: the server's numbers (authoritative) plus the day-by-day explanation
 * worked out on the phone from the same records.
 */
export function useStatement(employment: MyEmployment | undefined, month: ISOMonth) {
  const id = employment?.employmentId;
  const salary = useSalary(id, month);
  const records = useMonthRecords(id, month);
  const agreements = useAgreements(id);
  const exceptions = useMonthExceptions(id, month);

  const lines = useMemo(() => {
    if (!employment || !agreements.data || !exceptions.data || !records.data || !salary.data) return [];
    const versions = toEngineVersions(agreements.data);
    if (!versions.length) return [];
    const local = calculateMonth({
      month,
      today: todayIST(),
      employment: { startDate: employment.startDate, endDate: salary.data.endDate ?? employment.endDate },
      agreements: versions,
      exceptions: exceptions.data,
      payments: records.data.payments.map((p) => ({
        id: p.id,
        amountPaise: p.amountPaise,
        status: p.status,
        kind: p.kind,
      })),
      bonuses: records.data.bonuses,
      creditFromPreviousPaise: salary.data.creditPaise,
    });
    return local.explanation.filter((l) => HOW.includes(l.key));
  }, [employment, agreements.data, exceptions.data, records.data, salary.data, month]);

  return {
    salary: salary.data,
    records: records.data,
    lines,
    isPending: salary.isPending || records.isPending,
    isError: salary.isError || records.isError,
    refetch: () =>
      Promise.all([salary.refetch(), records.refetch(), agreements.refetch(), exceptions.refetch()]),
  };
}
