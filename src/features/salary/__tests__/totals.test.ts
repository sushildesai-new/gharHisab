import { fromServer } from '../api';
import { combineTotals } from '../totals';

// fromServer is pure; the API module only needs a client to exist.
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const month = (pending: number, overpaid: number, paid: number) =>
  fromServer({
    month: '2026-12',
    status: 'open',
    pending_paise: pending,
    overpaid_paise: overpaid,
    paid_paise: paid,
    earned_to_date_paise: 1000,
  });

describe('combineTotals', () => {
  it('does not let one helper’s overpayment reduce what another is owed', () => {
    const t = combineTotals([month(300000, 0, 200000), month(0, 20000, 520000)]);
    expect(t.pendingPaise).toBe(300000);
    expect(t.overpaidPaise).toBe(20000);
    expect(t.paidPaise).toBe(720000);
    expect(t.earnedToDatePaise).toBe(2000);
  });
});

describe('fromServer', () => {
  it('reads the server summary, including a settled month and its blocker', () => {
    const s = fromServer({
      month: '2026-11',
      status: 'settled',
      settle_blocker: null,
      payable_paise: '500000',
    });
    expect(s.status).toBe('settled');
    expect(s.payablePaise).toBe(500000);
    expect(s.settleBlocker).toBeNull();
  });
});
