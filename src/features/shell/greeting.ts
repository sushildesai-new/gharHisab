import type { TFunction } from 'i18next';

/** "Good morning, Asha" by the hour of the day. */
export function greeting(t: TFunction, name: string | null | undefined, now = new Date()): string {
  const h = now.getHours();
  const key = h < 12 ? 'greeting.morning' : h < 17 ? 'greeting.afternoon' : 'greeting.evening';
  return name ? t(key, { name: name.split(' ')[0] }) : t('greeting.plain');
}
