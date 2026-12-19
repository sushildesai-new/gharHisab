import { create } from 'zustand';

import type { ISODate } from '@/domain/dates';
import type { Weekday } from '@/domain/types';

import type { WorkType } from './api';

/** The "Add helper" form, kept across its three screens. */
export interface AddHelperDraft {
  helperName: string;
  /** E.164, already validated. */
  helperPhone: string;
  workType: WorkType;
  workTypeOther: string;
  monthlySalaryPaise: number;
  weeklyOffDays: Weekday[];
  startDate: ISODate;
  paymentDueDay: number;
}

interface DraftState {
  draft: Partial<AddHelperDraft>;
  update: (patch: Partial<AddHelperDraft>) => void;
  reset: () => void;
}

export const useAddHelperDraft = create<DraftState>((set) => ({
  draft: {},
  update: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  reset: () => set({ draft: {} }),
}));

export function isCompleteDraft(d: Partial<AddHelperDraft>): d is AddHelperDraft {
  return (
    !!d.helperName &&
    !!d.helperPhone &&
    !!d.workType &&
    d.monthlySalaryPaise !== undefined &&
    !!d.weeklyOffDays &&
    !!d.startDate &&
    d.paymentDueDay !== undefined
  );
}
