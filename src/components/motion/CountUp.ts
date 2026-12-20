import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/**
 * A number that rolls from its previous value to `target` (e.g. money in paise).
 * First render starts from 0 so totals "fill up" when a screen opens. Integers only.
 */
export function useCountUp(target: number, duration = motion.slow + 280): number {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (reduceMotion) {
      from.current = target;
      return;
    }
    const start = from.current;
    const began = Date.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (Date.now() - began) / duration);
      const next = Math.round(start + (target - start) * easeOutCubic(t));
      setValue(next);
      from.current = next;
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduceMotion]);

  return reduceMotion ? target : value;
}
