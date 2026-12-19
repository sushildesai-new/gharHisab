import { formatINR } from '@/lib/currency';
import type { Paise } from '@/domain/types';

import { Text, type TextProps } from './Text';

export function MoneyText({
  paise,
  hidePaiseIfWhole = true,
  ...rest
}: TextProps & { paise: Paise; hidePaiseIfWhole?: boolean }) {
  return (
    <Text variant="money" style={{ fontVariant: ['tabular-nums'] }} {...rest}>
      {formatINR(paise, { hidePaiseIfWhole })}
    </Text>
  );
}
