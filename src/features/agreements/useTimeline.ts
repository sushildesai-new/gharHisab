import { useMemo } from 'react';

import { buildTimeline } from '@/domain/agreements';
import { todayIST } from '@/lib/today';

import { useAgreements } from './api';

/** The agreement timeline of one employment, as of today in India. */
export function useTimeline(employmentId: string | undefined) {
  const query = useAgreements(employmentId);
  const timeline = useMemo(
    () => (query.data ? buildTimeline(query.data, todayIST()) : undefined),
    [query.data],
  );
  return { ...query, timeline };
}
