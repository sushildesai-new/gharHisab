import type { Href } from 'expo-router';

import type { AppNotification } from './api';

/**
 * Where tapping a notification takes you. Screens re-check the current state, so an old
 * notification (e.g. terms already answered) lands on a page that says so instead of failing.
 */
export function notificationTarget(n: AppNotification, role: 'owner' | 'helper'): Href | null {
  const emp = n.employment_id;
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
      default:
        return emp ? { pathname: '/helper/house/[employmentId]', params: { employmentId: emp } } : null;
    }
  }
  return emp ? { pathname: '/owner/helper/[employmentId]', params: { employmentId: emp } } : null;
}
