import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addMonths, datesOfMonth, type ISODate, type ISOMonth } from '@/domain/dates';
import type { AttendanceException } from '@/domain/types';
import { useUserId } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type Tables = Database['public']['Tables'];
export type LeaveReason = Database['public']['Enums']['leave_reason'];
export type LeaveStatus = Database['public']['Enums']['leave_status'];

export interface ConcernRecord {
  id: string;
  exceptionId: string;
  message: string | null;
  status: 'open' | 'resolved';
  resolution: 'kept_absent' | 'changed_to_present' | null;
  resolutionNote: string | null;
  createdAt: string;
}

/** An exception plus who/why, for the day sheet. Voided rows are never returned. */
export interface ExceptionRecord extends AttendanceException {
  note: string | null;
  leaveRequestId: string | null;
  concern: ConcernRecord | null;
}

export interface LeaveRequest {
  id: string;
  employmentId: string;
  startDate: ISODate;
  endDate: ISODate;
  reason: LeaveReason;
  note: string | null;
  status: LeaveStatus;
  decisionNote: string | null;
  createdAt: string;
}

const concernFromRow = (r: Tables['attendance_concerns']['Row']): ConcernRecord => ({
  id: r.id,
  exceptionId: r.exception_id,
  message: r.message,
  status: r.status,
  resolution: r.resolution,
  resolutionNote: r.resolution_note,
  createdAt: r.created_at,
});

const leaveFromRow = (r: Tables['leave_requests']['Row']): LeaveRequest => ({
  id: r.id,
  employmentId: r.employment_id,
  startDate: r.start_date,
  endDate: r.end_date,
  reason: r.reason,
  note: r.note,
  status: r.status,
  decisionNote: r.decision_note,
  createdAt: r.created_at,
});

export const attendanceKeys = {
  month: (uid: string | null, employmentId: string | undefined, month: ISOMonth) =>
    ['attendance', uid, employmentId, month] as const,
  leave: (uid: string | null, employmentId: string | undefined) => ['leave', uid, employmentId] as const,
};

/** The live exceptions of one month (with their latest concern). */
export function useMonthExceptions(employmentId: string | undefined, month: ISOMonth) {
  const uid = useUserId();
  return useQuery({
    queryKey: attendanceKeys.month(uid, employmentId, month),
    enabled: !!uid && !!employmentId,
    queryFn: async (): Promise<ExceptionRecord[]> => {
      const days = datesOfMonth(month);
      const { data, error } = await supabase
        .from('attendance_exceptions')
        .select('*, attendance_concerns(*)')
        .eq('employment_id', employmentId!)
        .gte('work_date', days[0])
        .lte('work_date', days[days.length - 1])
        .neq('state', 'voided')
        .order('work_date');
      if (error) throw error;
      return data.map((r) => {
        const concerns = (r.attendance_concerns ?? [])
          .map(concernFromRow)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return {
          id: r.id,
          date: r.work_date,
          kind: r.kind,
          state: r.state,
          note: r.note,
          leaveRequestId: r.leave_request_id,
          concern: concerns[0] ?? null,
        };
      });
    },
  });
}

/** Leave requests of one employment, newest first. */
export function useLeaveRequests(employmentId: string | undefined) {
  const uid = useUserId();
  return useQuery({
    queryKey: attendanceKeys.leave(uid, employmentId),
    enabled: !!uid && !!employmentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leave_requests')
        .select('*')
        .eq('employment_id', employmentId!)
        .order('start_date', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data.map(leaveFromRow);
    },
  });
}

/** Everything that needs my answer as an owner: pending leave and open concerns, per employment. */
export function useOwnerTodo() {
  const uid = useUserId();
  return useQuery({
    queryKey: ['leave', uid, 'owner-todo'],
    enabled: !!uid,
    queryFn: async () => {
      const [leave, concerns] = await Promise.all([
        supabase
          .from('leave_requests')
          .select('employment_id, employments!inner(owner_id)')
          .eq('status', 'pending')
          .eq('employments.owner_id', uid!),
        supabase
          .from('attendance_exceptions')
          .select('employment_id, employments!inner(owner_id)')
          .eq('state', 'disputed')
          .eq('employments.owner_id', uid!),
      ]);
      if (leave.error) throw leave.error;
      if (concerns.error) throw concerns.error;
      const count = (rows: { employment_id: string }[]) =>
        rows.reduce<Record<string, number>>(
          (m, r) => ({ ...m, [r.employment_id]: (m[r.employment_id] ?? 0) + 1 }),
          {},
        );
      return { leave: count(leave.data), concerns: count(concerns.data) };
    },
  });
}

// ---------------------------------------------------------------------------
// Mutations. All go through database functions that check who may do what.
// ---------------------------------------------------------------------------

function useAttendanceMutation<TArgs>(run: (args: TArgs) => PromiseLike<{ error: unknown }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: TArgs) => {
      const { error } = await run(args);
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all(
        ['attendance', 'leave', 'salary', 'notifications'].map((k) =>
          queryClient.invalidateQueries({ queryKey: [k] }),
        ),
      ),
  });
}

export const useMarkAbsent = () =>
  useAttendanceMutation((a: { employmentId: string; date: ISODate; note?: string }) =>
    supabase.rpc('mark_absent', { p_employment_id: a.employmentId, p_date: a.date, p_note: a.note ?? '' }),
  );

export const useMarkOwnerDayOff = () =>
  useAttendanceMutation((a: { employmentId: string; date: ISODate; note?: string }) =>
    supabase.rpc('mark_owner_day_off', {
      p_employment_id: a.employmentId,
      p_date: a.date,
      p_note: a.note ?? '',
    }),
  );

export const useRemoveMark = () =>
  useAttendanceMutation((exceptionId: string) =>
    supabase.rpc('remove_attendance_mark', { p_exception_id: exceptionId }),
  );

export const useRaiseConcern = () =>
  useAttendanceMutation((a: { exceptionId: string; message: string }) =>
    supabase.rpc('raise_concern', { p_exception_id: a.exceptionId, p_message: a.message }),
  );

export const useResolveConcern = () =>
  useAttendanceMutation((a: { concernId: string; keepAbsent: boolean; note: string }) =>
    supabase.rpc('resolve_concern', {
      p_concern_id: a.concernId,
      p_keep_absent: a.keepAbsent,
      p_note: a.note,
    }),
  );

export const useRequestLeave = () =>
  useAttendanceMutation(
    (a: { employmentId: string; start: ISODate; end: ISODate; reason: LeaveReason; note: string }) =>
      supabase.rpc('request_leave', {
        p_employment_id: a.employmentId,
        p_start: a.start,
        p_end: a.end,
        p_reason: a.reason,
        p_note: a.note,
      }),
  );

export const useDecideLeave = () =>
  useAttendanceMutation((a: { leaveId: string; approve: boolean; note?: string }) =>
    supabase.rpc('decide_leave', { p_leave_id: a.leaveId, p_approve: a.approve, p_note: a.note ?? '' }),
  );

export const useCancelLeave = () =>
  useAttendanceMutation((leaveId: string) => supabase.rpc('cancel_leave', { p_leave_id: leaveId }));

/** Months a calendar may show: from the employment's start month to two months ahead. */
export function monthRange(startDate: ISODate, today: ISODate): { first: ISOMonth; last: ISOMonth } {
  return { first: startDate.slice(0, 7), last: addMonths(today.slice(0, 7), 2) };
}
