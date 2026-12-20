import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Light tactile feedback. Silently does nothing where haptics are unavailable (web, old devices). */
const enabled = Platform.OS === 'ios' || Platform.OS === 'android';

export function tapHaptic() {
  if (enabled) Haptics.selectionAsync().catch(() => {});
}

export function pressHaptic() {
  if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function successHaptic() {
  if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
