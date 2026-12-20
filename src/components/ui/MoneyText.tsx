import { useCountUp } from '@/components/motion';
import type { Paise } from '@/domain/types';
import { formatINR } from '@/lib/currency';

import { Text, type TextProps } from './Text';

/**
 * Money in Baloo with tabular figures. By default it rolls up to its value; screen readers
 * always get the final amount.
 */
export function MoneyText({
  paise,
  hidePaiseIfWhole = true,
  animate = true,
  ...rest
}: TextProps & { paise: Paise; hidePaiseIfWhole?: boolean; animate?: boolean }) {
  const shown = useCountUp(paise);
  const finalText = formatINR(paise, { hidePaiseIfWhole });
  const value = animate ? shown : paise;
  // While rolling, show whole rupees so the width does not jump between "₹1,234" and "₹1,234.56".
  const text = value === paise ? finalText : formatINR(Math.round(value / 100) * 100, { hidePaiseIfWhole: true });
  return (
    <Text variant="money" style={{ fontVariant: ['tabular-nums'] }} accessibilityLabel={finalText} {...rest}>
      {text}
    </Text>
  );
}
