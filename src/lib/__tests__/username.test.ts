import { normalizeUsername, toAuthEmail, validateUsername } from '../username';

describe('usernames', () => {
  it('normalizes case and outer spaces', () => {
    expect(normalizeUsername('  Lakshmi.K ')).toBe('lakshmi.k');
  });

  it('accepts letters, digits, dots and underscores, 3 to 20 long', () => {
    expect(validateUsername('asha')).toBeNull();
    expect(validateUsername('asha_k.92')).toBeNull();
    expect(validateUsername('ABC')).toBeNull();
  });

  it('rejects bad lengths and characters', () => {
    expect(validateUsername('ab')).toBe('length');
    expect(validateUsername('a'.repeat(21))).toBe('length');
    expect(validateUsername('asha k')).toBe('characters');
    expect(validateUsername('asha@home')).toBe('characters');
    expect(validateUsername('आशा')).toBe('characters');
  });

  it('maps to the internal sign-in email', () => {
    expect(toAuthEmail(' Asha ')).toBe('asha@users.gharhisab.app');
  });
});
