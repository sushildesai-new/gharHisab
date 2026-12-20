import type { Paise } from '@/domain/types';

import type { MonthSalary } from './api';

export interface MonthTotals {
  earnedToDatePaise: Paise;
  paidPaise: Paise;
  pendingPaise: Paise;
  overpaidPaise: Paise;
  provisionalPaise: Paise;
  earlierPendingPaise: Paise;
}

/**
 * Adds up several employments' months (server numbers). Like `combineSummaries` in
 * src/domain/salary.ts, pending and overpaid are added per employment and never netted:
 * extra paid to one helper does not reduce what is owed to another.
 */
export function combineTotals(months: readonly MonthSalary[]): MonthTotals {
  return months.reduce<MonthTotals>(
    (t, m) => ({
      earnedToDatePaise: t.earnedToDatePaise + m.earnedToDatePaise,
      paidPaise: t.paidPaise + m.paidPaise,
      pendingPaise: t.pendingPaise + m.pendingPaise,
      overpaidPaise: t.overpaidPaise + m.overpaidPaise,
      provisionalPaise: t.provisionalPaise + m.provisionalPaise,
      earlierPendingPaise: t.earlierPendingPaise + m.earlierPendingPaise,
    }),
    {
      earnedToDatePaise: 0,
      paidPaise: 0,
      pendingPaise: 0,
      overpaidPaise: 0,
      provisionalPaise: 0,
      earlierPendingPaise: 0,
    },
  );
}
