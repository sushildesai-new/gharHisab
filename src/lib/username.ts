/**
 * Usernames for password sign-in. Supabase signs users in by email, so a username is turned
 * into an internal address that never receives mail: `lakshmi` → `lakshmi@users.gharhisab.app`.
 * The database enforces the same rule on profiles.username.
 */
export const USERNAME_RULE = /^[a-z0-9_.]{3,20}$/;
export const AUTH_EMAIL_DOMAIN = 'users.gharhisab.app';
export const MIN_PASSWORD_LENGTH = 8;

/** " Lakshmi " → "lakshmi". Spaces around it are dropped; inner spaces stay (and fail the rule). */
export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export type UsernameProblem = 'length' | 'characters';

/** Null when fine, otherwise why not. */
export function validateUsername(input: string): UsernameProblem | null {
  const u = normalizeUsername(input);
  if (u.length < 3 || u.length > 20) return 'length';
  return USERNAME_RULE.test(u) ? null : 'characters';
}

export function toAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${AUTH_EMAIL_DOMAIN}`;
}
