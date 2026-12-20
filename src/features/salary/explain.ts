import { format, parseISO } from 'date-fns';
import type { TFunction } from 'i18next';

import type { ExplanationLine } from '@/domain/salary';
import { formatINR } from '@/lib/currency';

const day = (iso: string) => format(parseISO(iso), 'EEE, d MMM');

/** Turn the salary engine's explanation lines into sentences in the user's language. */
export function explainLine(t: TFunction, line: ExplanationLine): string {
  switch (line.key) {
    case 'rate':
      return t('salary.explain.rate', {
        salary: formatINR(line.salaryPaise, { hidePaiseIfWhole: true }),
        days: line.daysInMonth,
        rate: formatINR(line.dayRatePaise),
      });
    case 'partialMonth':
      return t('salary.explain.partialMonth', {
        active: line.activeDays,
        days: line.daysInMonth,
        amount: formatINR(line.expectedPaise),
      });
    case 'absence':
      return t('salary.explain.absence', { date: day(line.date), amount: formatINR(line.amountPaise) });
    case 'underReview':
      return t('salary.explain.underReview', { date: day(line.date), amount: formatINR(line.amountPaise) });
    case 'bonus':
      return t('salary.explain.bonus', { amount: formatINR(line.amountPaise), note: line.note });
    case 'payable':
    case 'credit':
    case 'paid':
    case 'pending':
    case 'overpaid':
      return t(`salary.explain.${line.key}`, { amount: formatINR(line.amountPaise) });
  }
}
