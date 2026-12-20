import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

/**
 * Google and Apple sign-in. Both hand Supabase an ID token (signInWithIdToken); no browser
 * redirect. Each button shows only when it can work:
 *  - Google: needs its client IDs and a development/production build (not Expo Go).
 *  - Apple: iPhone only, and EXPO_PUBLIC_APPLE_SIGN_IN=true once the Apple provider is set up
 *    in Supabase. Apple requires it in the App Store whenever Google sign-in is offered.
 */

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export const googleSignInAvailable =
  !isExpoGo && !!googleWebClientId && (Platform.OS === 'android' || (Platform.OS === 'ios' && !!googleIosClientId));

export const appleSignInEnabled = Platform.OS === 'ios' && process.env.EXPO_PUBLIC_APPLE_SIGN_IN === 'true';

/** Thrown when the user closes the Google/Apple sheet. Screens ignore it. */
export class SignInCancelled extends Error {
  constructor() {
    super('sign_in_cancelled');
  }
}

type GoogleModule = typeof import('@react-native-google-signin/google-signin');
let google: GoogleModule | null = null;

function loadGoogle(): GoogleModule {
  if (!google) {
    // Loaded on first use: the native module does not exist in Expo Go.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    google = require('@react-native-google-signin/google-signin') as GoogleModule;
    google.GoogleSignin.configure({ webClientId: googleWebClientId, iosClientId: googleIosClientId });
  }
  return google;
}

export async function signInWithGoogle(): Promise<void> {
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = loadGoogle();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) throw new SignInCancelled();
    const token = response.data.idToken;
    if (!token) throw new Error('google_no_token');
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token });
    if (error) throw error;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) throw new SignInCancelled();
    throw e;
  }
}

/** Signs out of Google too, so the next sign-in can pick another account. Safe to call always. */
export async function signOutOfGoogle(): Promise<void> {
  if (!googleSignInAvailable || !google) return;
  try {
    await google.GoogleSignin.signOut();
  } catch {
    // Not signed in with Google.
  }
}

export async function signInWithApple(): Promise<void> {
  const Apple = await import('expo-apple-authentication');
  let credential;
  try {
    credential = await Apple.signInAsync({
      requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') throw new SignInCancelled();
    throw e;
  }
  if (!credential.identityToken) throw new Error('apple_no_token');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
  if (error) throw error;
  // Apple shares the name only on the very first sign-in; keep it if the profile has none.
  const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ').trim();
  if (name) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from('profiles').update({ full_name: name.slice(0, 80) }).eq('id', data.user.id).is('full_name', null);
    }
  }
}

export async function appleSignInAvailable(): Promise<boolean> {
  if (!appleSignInEnabled) return false;
  const Apple = await import('expo-apple-authentication');
  return Apple.isAvailableAsync();
}
