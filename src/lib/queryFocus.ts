import { focusManager } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

/** Tell React Query when the app comes to the foreground, so stale data refetches then. */
export function connectQueryFocus() {
  if (Platform.OS === 'web') return;
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}
