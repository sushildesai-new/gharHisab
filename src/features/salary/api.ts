import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ISODate, ISOMonth } from '@/domain/dates';
import type { Paise } from '@/domain/types';
import { useUserId } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type PaymentMethod = Database['public']['Enums']['payment_method'];
export type PaymentKind = Database['public']['Enums']['payment_kind'];
export type SettleBlocker =
  'month_not_over' | 'earlier_month_open' | 'open_concerns' | 'pending_leave' | 'still_to_pay';

/** The server's numbers for one month (authoritative: screens show these). */
export interface MonthSalary {
  month: ISOMonth;
  status: 'open' | 'settled';
  settledAt: string | null;
  settleBlocker: SettleBlocker | null;
  daysInMonth: number;
  activeDays: number;
  expectedPaise: Paise;
  deductionsPaise: Paise;
  absentDays: number;
  provisionalPaise: Paise;
  underReviewDays: number;
  leaveDays: number;
  ownerDaysOff: number;
  bonusPaise: Paise;
  payablePaise: Paise;
  earnedToDatePaise: Paise;
  paidPaise: Paise;
  advancePaise: Paise;
  creditPaise: Paise;
  balancePaise: Paise;
  pendingPaise: Paise;
  overpaidPaise: Paise;
  /** Still unpaid in earlier months that are not settled. */
  earlierPendingPaise: Paise;
  endDate: ISODate | null;
}

const num = (v: unknown) => (typeof v === 'number' ? v : Number(v ?? 0));

export function fromServer(j: unknown): MonthSalary {
  const r = (j ?? {}) as Record<string, unknown>;
  return {
    month: String(r.month),
    status: r.status === 'settled' ? 'settled' : 'open',
    settledAt: (r.settled_at as string | null) ?? null,
    settleBlocker: (r.settle_blocker as SettleBlocker | null) ?? null,
    daysInMonth: num(r.days_in_month),
    activeDays: num(r.active_days),
    expectedPaise: num(r.expected_paise),
    deductionsPaise: num(r.deductions_paise),
    absentDays: num(r.absent_days),
    provisionalPaise: num(r.provisional_paise),
    underReviewDays: num(r.under_review_days),
    leaveDays: num(r.leave_days),
    ownerDaysOff: num(r.owner_days_off),
    bonusPaise: num(r.bonus_paise),
    payablePaise: num(r.payable_paise),
    earnedToDatePaise: num(r.earned_to_date_paise),
    paidPaise: num(r.paid_paise),
    advancePaise: num(r.advance_paise),
    creditPaise: num(r.credit_paise),
    balancePaise: num(r.balance_paise),
    pendingPaise: num(r.pending_paise),
    overpaidPaise: num(r.overpaid_paise),
    earlierPendingPaise: num(r.earlier_pending_paise),
    endDate: (r.end_date as string | null) ?? null,
  };
}

export interface PaymentRow {
  id: string;
  month: ISOMonth;
  amountPaise: Paise;
  paidOn: ISODate;
  method: PaymentMethod;
  kind: PaymentKind;
  note: string | null;
  status: 'recorded' | 'reversed';
  reversalReason: string | null;
}

export interface BonusRow {
  id: string;
  amountPaise: Paise;
  note: string;
}

const monthStart = (m: ISOMonth) => `${m}-01`;

export const salaryKeys = {
  month: (uid: string | null, employmentId: string | undefined, month: ISOMonth) =>
    ['salary', uid, employmentId, month] as const,
  records: (uid: string | null, employmentId: string | undefined, month: ISOMonth) =>
    ['salary', uid, employmentId, month, 'records'] as const,
  overview: (uid: string | null, month: ISOMonth) => ['salary', uid, 'overview', month] as const,
};

async function fetchSalary(employmentId: string, month: ISOMonth) {
  const { data, error } = await supabase.rpc('get_salary', {
    p_employment_id: employmentId,
    p_month: monthStart(month),
  });
  if (error) throw error;
  return fromServer(data);
}

export function useSalary(employmentId: string | undefined, month: ISOMonth) {
  const uid = useUserId();
  return useQuery({
    queryKey: salaryKeys.month(uid, employmentId, month),
    enabled: !!uid && !!employmentId,
    queryFn: () => fetchSalary(employmentId!, month),
  });
}

/** Several months of one employment at once (e.g. to find the oldest unpaid month). */
export function useSalaries(employmentId: string | undefined, months: ISOMonth[]) {
  const uid = useUserId();
  return useQueries({
    queries: months.map((month) => ({
      queryKey: salaryKeys.month(uid, employmentId, month),
      enabled: !!uid && !!employmentId,
      queryFn: () => fetchSalary(employmentId!, month),
    })),
  });
}

/** Payments and bonuses recorded against one month. */
export function useMonthRecords(employmentId: string | undefined, month: ISOMonth) {
  const uid = useUserId();
  return useQuery({
    queryKey: salaryKeys.records(uid, employmentId, month),
    enabled: !!uid && !!employmentId,
    queryFn: async () => {
      const [payments, bonuses] = await Promise.all([
        supabase
          .from('payments')
          .select('*')
          .eq('employment_id', employmentId!)
          .eq('month', monthStart(month))
          .order('paid_on', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('salary_adjustments')
          .select('*')
          .eq('employment_id', employmentId!)
          .eq('month', monthStart(month))
          .eq('status', 'active')
          .order('created_at'),
      ]);
      if (payments.error) throw payments.error;
      if (bonuses.error) throw bonuses.error;
      return {
        payments: payments.data.map((p): PaymentRow => ({
          id: p.id,
          month: p.month.slice(0, 7),
          amountPaise: p.amount_paise,
          paidOn: p.paid_on,
          method: p.method,
          kind: p.kind,
          note: p.note,
          status: p.status,
          reversalReason: p.reversal_reason,
        })),
        bonuses: bonuses.data.map((b): BonusRow => ({ id: b.id, amountPaise: b.amount_paise, note: b.note })),
      };
    },
  });
}

/** This month for every employment I am part of (Home totals). */
export function useSalaryOverview(month: ISOMonth) {
  const uid = useUserId();
  return useQuery({
    queryKey: salaryKeys.overview(uid, month),
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_salary_overview', { p_month: monthStart(month) });
      if (error) throw error;
      return data.map((r) => ({
        employmentId: r.employment_id,
        role: r.my_role,
        salary: fromServer(r.summary),
      }));
    },
  });
}

// ---------------------------------------------------------------------------
// Mutations (owner). The database functions check who may do what.
// ---------------------------------------------------------------------------

function useSalaryMutation<TArgs, TResult = void>(
  run: (args: TArgs) => PromiseLike<{ data?: unknown; error: unknown }>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: TArgs) => {
      const { data, error } = await run(args);
      if (error) throw error;
      return data as TResult;
    },
    onSuccess: () =>
      Promise.all(
        ['salary', 'attendance', 'leave', 'employments', 'notifications'].map((k) =>
          queryClient.invalidateQueries({ queryKey: [k] }),
        ),
      ),
  });
}

export const useRecordPayment = () =>
  useSalaryMutation(
    (a: {
      employmentId: string;
      month: ISOMonth;
      amountPaise: Paise;
      paidOn: ISODate;
      method: PaymentMethod;
      kind: PaymentKind;
      note: string;
    }) =>
      supabase.rpc('record_payment', {
        p_employment_id: a.employmentId,
        p_month: monthStart(a.month),
        p_amount_paise: a.amountPaise,
        p_paid_on: a.paidOn,
        p_method: a.method,
        p_kind: a.kind,
        p_note: a.note,
      }),
  );

export const useReversePayment = () =>
  useSalaryMutation((a: { paymentId: string; reason: string }) =>
    supabase.rpc('reverse_payment', { p_payment_id: a.paymentId, p_reason: a.reason }),
  );

export const useAddBonus = () =>
  useSalaryMutation((a: { employmentId: string; month: ISOMonth; amountPaise: Paise; note: string }) =>
    supabase.rpc('add_bonus', {
      p_employment_id: a.employmentId,
      p_month: monthStart(a.month),
      p_amount_paise: a.amountPaise,
      p_note: a.note,
    }),
  );

export const useRemoveBonus = () =>
  useSalaryMutation((bonusId: string) => supabase.rpc('remove_bonus', { p_bonus_id: bonusId }));

export const useSettleMonth = () =>
  useSalaryMutation((a: { employmentId: string; month: ISOMonth }) =>
    supabase.rpc('settle_month', { p_employment_id: a.employmentId, p_month: monthStart(a.month) }),
  );

/** Preview (confirm = false) or end the employment. Returns the final month's numbers. */
export function useEndEmployment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (a: { employmentId: string; lastDay: ISODate; confirm: boolean }) => {
      const { data, error } = await supabase.rpc('end_employment', {
        p_employment_id: a.employmentId,
        p_last_day: a.lastDay,
        p_confirm: a.confirm,
      });
      if (error) throw error;
      return fromServer(data);
    },
    onSuccess: (_d, a) =>
      a.confirm
        ? Promise.all(
            ['salary', 'attendance', 'leave', 'employments', 'agreements', 'notifications'].map((k) =>
              queryClient.invalidateQueries({ queryKey: [k] }),
            ),
          )
        : undefined,
  });
}
