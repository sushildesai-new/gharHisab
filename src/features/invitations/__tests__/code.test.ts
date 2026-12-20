import { cleanInviteCode, formatInviteCode } from '../api';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('invite codes', () => {
  it('cleans what people type', () => {
    expect(cleanInviteCode(' ab3 k-7q ')).toBe('AB3K7Q');
  });
  it('groups for reading aloud', () => {
    expect(formatInviteCode('AB3K7Q')).toBe('AB3 K7Q');
    expect(formatInviteCode('AB3')).toBe('AB3');
  });
});
