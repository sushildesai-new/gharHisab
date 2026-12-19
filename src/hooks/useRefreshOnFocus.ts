import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Refetch when the screen comes back into view (switching tabs, going back), so changes the
 * other person made (accepting terms, answering an invitation) show up without pulling to refresh.
 * Skips the first focus, when the query has just loaded anyway.
 */
export function useRefreshOnFocus(...refetchers: (() => unknown)[]) {
  const first = useRef(true);
  const latest = useRef(refetchers);
  useEffect(() => {
    latest.current = refetchers;
  });
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      latest.current.forEach((refetch) => refetch());
    }, []),
  );
}
