import type { TFunction } from 'i18next';

/** Error codes raised by our database functions (private.raise_error). */
const KNOWN_CODES = [
  'not_authenticated',
  'invalid_name',
  'invalid_phone',
  'work_type_other_required',
  'invalid_start_date',
  'invalid_salary',
  'invalid_payment_day',
  'invalid_weekly_off',
  'too_many_invitations',
  'already_added',
  'invitation_not_found',
  'invitation_not_pending',
  'invitation_expired',
  'not_found',
  'employment_not_active',
  'no_change',
  'invalid_effective_date',
  'agreement_not_pending',
  'proposal_expired',
  'month_closed',
  'date_in_future',
  'not_a_workday',
  'already_marked',
  'on_leave',
  'invalid_date',
  'cannot_raise_concern',
  'concern_not_open',
  'note_required',
  'invalid_request',
  'invalid_dates',
  'no_workdays',
  'leave_overlaps',
  'leave_not_pending',
  'cannot_cancel_leave',
  'month_settled',
  'invalid_month',
  'invalid_amount',
  'invalid_paid_on',
  'advance_current_month_only',
  'payment_already_reversed',
  'invalid_end_date',
  'month_not_over',
  'earlier_month_open',
  'open_concerns',
  'pending_leave',
  'still_to_pay',
  'too_many_attempts',
  'invalid_email',
] as const;
export type ErrorCode = (typeof KNOWN_CODES)[number];

function messageOf(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return '';
}

function codeOf(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code;
  return '';
}

/** Supabase Auth error codes (error.code) we explain in our own words. */
const AUTH_CODES: Record<string, 'wrong_login' | 'username_taken' | 'weak_password' | 'wrong_code' | 'slow_down'> = {
  invalid_credentials: 'wrong_login',
  user_already_exists: 'username_taken',
  email_exists: 'username_taken',
  weak_password: 'weak_password',
  otp_expired: 'wrong_code',
  over_request_rate_limit: 'slow_down',
  over_email_send_rate_limit: 'slow_down',
};

/** A short, translated, user-facing message for any error. Never shows raw server text. */
export function errorMessage(t: TFunction, error: unknown): string {
  const msg = messageOf(error);
  if ((KNOWN_CODES as readonly string[]).includes(msg)) return t(`errors.${msg as ErrorCode}`);
  const authKey = AUTH_CODES[codeOf(error)];
  if (authKey) return t(`errors.${authKey}`);
  if (/network|fetch/i.test(msg)) return t('errors.network');
  if (/token has expired|invalid/i.test(msg) && /otp|token/i.test(msg)) return t('errors.wrong_code');
  if (/rate limit|too many|security purposes/i.test(msg)) return t('errors.slow_down');
  return t('errors.generic');
}
