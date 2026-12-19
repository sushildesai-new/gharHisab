import { formatINR, parseRupeesToPaise } from '../currency';

test('formatINR uses Indian digit grouping', () => {
  expect(formatINR(0)).toBe('₹0.00');
  expect(formatINR(483871)).toBe('₹4,838.71');
  expect(formatINR(500000, { hidePaiseIfWhole: true })).toBe('₹5,000');
  expect(formatINR(123456789)).toBe('₹12,34,567.89');
  expect(formatINR(-20000)).toBe('−₹200.00');
});

test('parseRupeesToPaise', () => {
  expect(parseRupeesToPaise('5000')).toBe(500000);
  expect(parseRupeesToPaise('₹ 4,838.71')).toBe(483871);
  expect(parseRupeesToPaise('12.5')).toBe(1250);
  expect(parseRupeesToPaise('12.345')).toBeNull();
  expect(parseRupeesToPaise('abc')).toBeNull();
  expect(parseRupeesToPaise('')).toBeNull();
});
