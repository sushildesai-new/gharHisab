import { formatPhone, normalizeIndianMobile } from '../phone';

test.each([
  ['9876543210', '+919876543210'],
  ['98765 43210', '+919876543210'],
  ['+91 98765-43210', '+919876543210'],
  ['919876543210', '+919876543210'],
  ['09876543210', '+919876543210'],
  ['6000000000', '+916000000000'],
])('normalizes %s', (input, expected) => {
  expect(normalizeIndianMobile(input)).toBe(expected);
});

test.each(['', '12345', '5876543210', '98765432101', '+1 415 555 0100', 'abcdefghij'])(
  'rejects %s',
  (input) => {
    expect(normalizeIndianMobile(input)).toBeNull();
  },
);

test('formatPhone', () => {
  expect(formatPhone('+919876543210')).toBe('+91 98765 43210');
  expect(formatPhone('+14155550100')).toBe('+14155550100');
});
