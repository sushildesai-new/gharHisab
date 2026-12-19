import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Database } from '@/types/database';

/**
 * Supabase client. Only the public URL and the publishable (anon) key belong in the app;
 * every access rule is enforced by RLS and RPC functions in the database.
 * The service-role key must NEVER appear here.
 */
const configuredUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!configuredUrl || !anonKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local.',
  );
}

/**
 * Local development: "127.0.0.1" on a phone means the phone itself, not the Mac running Supabase.
 * In dev builds, point a localhost URL at the Mac's address as Expo sees it (the host that serves
 * the JS bundle), so the same .env.local works in simulators and on real phones on the same Wi-Fi.
 */
export function resolveDevUrl(raw: string, hostUri: string | undefined): string {
  const devHost = hostUri?.split(':')[0];
  if (!devHost || devHost === 'localhost' || devHost === '127.0.0.1') return raw;
  // React Native's URL cannot set a hostname, so swap it in the string.
  return raw.replace(/^(https?:\/\/)(127\.0\.0\.1|localhost)(?=[:/]|$)/, `$1${devHost}`);
}

const url = __DEV__ ? resolveDevUrl(configuredUrl, Constants.expoConfig?.hostUri) : configuredUrl;


/**
 * Session storage. SecureStore (Keychain / Keystore) on phones. It is limited to about 2 KB per
 * value, so large values are split into chunks.
 */
const CHUNK = 1800;
const secureStorage = {
  async getItem(key: string) {
    const count = await SecureStore.getItemAsync(`${key}.n`);
    if (!count) return SecureStore.getItemAsync(key);
    const parts = await Promise.all(
      Array.from({ length: Number(count) }, (_, i) => SecureStore.getItemAsync(`${key}.${i}`)),
    );
    return parts.join('');
  },
  async setItem(key: string, value: string) {
    await secureStorage.removeItem(key);
    const parts = value.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, 'g')) ?? [''];
    await Promise.all(parts.map((p, i) => SecureStore.setItemAsync(`${key}.${i}`, p)));
    await SecureStore.setItemAsync(`${key}.n`, String(parts.length));
  },
  async removeItem(key: string) {
    const count = await SecureStore.getItemAsync(`${key}.n`);
    if (count) {
      await Promise.all(
        Array.from({ length: Number(count) }, (_, i) => SecureStore.deleteItemAsync(`${key}.${i}`)),
      );
      await SecureStore.deleteItemAsync(`${key}.n`);
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const supabase = createClient<Database>(url, anonKey, {
  auth: {
    storage: Platform.OS === 'web' ? undefined : secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
