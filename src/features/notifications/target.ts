import type { Href } from 'expo-router';

import type { AppNotification } from './api';

/**
 * Where tapping a notification takes you. Screens re-check the current state, so an old
 * notification (e.g. terms already answered) lands on a page that says so instead of failing.
 */
export function notificationTarget(n: AppNotification, role: 'owner' | 'helper'): Href | null {
  const emp = n.employment_id;
  const params = (n.params ?? {}) as Record<string, unknown>;
  const date = typeof params.date === 'string' ? params.date : undefined;
  const dayParams = emp ? (date ? { employmentId: emp, date } : { employmentId: emp }) : null;
  const month = typeof params.month === 'string' ? params.month.slice(0, 7) : undefined;
  const monthParams = emp ? (month ? { employmentId: emp, month } : { employmentId: emp }) : null;
  const money = ['payment_recorded', 'payment_reversed', 'bonus_added', 'month_settled'].includes(n.type);
  if (money && monthParams) {
    return role === 'helper'
      ? { pathname: '/helper/house/[employmentId]/salary', params: monthParams }
      : { pathname: '/owner/helper/[employmentId]/salary', params: monthParams };
  }

  if (role === 'helper') {
    switch (n.type) {
      case 'invitation_received':
        return n.entity_id
          ? { pathname: '/helper/invitation/[invitationId]', params: { invitationId: n.entity_id } }
          : '/helper';
      case 'agreement_proposed':
        return emp
          ? { pathname: '/helper/house/[employmentId]/review-terms', params: { employmentId: emp } }
          : null;
      case 'absence_recorded':
      case 'absence_removed':
      case 'owner_day_off':
      case 'concern_resolved':
        return dayParams ? { pathname: '/helper/house/[employmentId]/attendance', params: dayParams } : null;
      default:
        return emp ? { pathname: '/helper/house/[employmentId]', params: { employmentId: emp } } : null;
    }
  }
  if (n.type === 'concern_raised' && dayParams) {
    return { pathname: '/owner/helper/[employmentId]/attendance', params: dayParams };
  }
  return emp ? { pathname: '/owner/helper/[employmentId]', params: { employmentId: emp } } : null;
}
