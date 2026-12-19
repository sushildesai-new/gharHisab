/**
 * Indian mobile numbers. The database accepts only `+91` followed by 10 digits that start
 * with 6-9 (see private.is_valid_phone).
 */
const MOBILE = /^[6-9]\d{9}$/;

/** "98765 43210", "+91 98765-43210", "098765 43210" → "+919876543210". Returns null if invalid. */
export function normalizeIndianMobile(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return MOBILE.test(digits) ? `+91${digits}` : null;
}

/** "+919876543210" → "+91 98765 43210" */
export function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}
