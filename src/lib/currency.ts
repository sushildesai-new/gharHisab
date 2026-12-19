import type { Paise } from '@/domain/types';

/**
 * Format paise as Indian rupees with Indian digit grouping: 123456789 → "₹12,34,567.89".
 * Done by hand rather than with Intl so the output is the same on every device and engine.
 */
export function formatINR(paise: Paise, opts: { hidePaiseIfWhole?: boolean } = {}): string {
  if (!Number.isSafeInteger(paise)) throw new Error('paise must be a safe integer');
  const negative = paise < 0;
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const fraction = abs % 100;

  const digits = String(rupees);
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;

  const showFraction = !(opts.hidePaiseIfWhole && fraction === 0);
  const body = showFraction ? `${grouped}.${String(fraction).padStart(2, '0')}` : grouped;
  return `${negative ? '−' : ''}₹${body}`;
}

/** Parse what a user types ("5000", "5,000.5", "₹ 4,838.71") into paise, or null if invalid. */
export function parseRupeesToPaise(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  const m = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}
