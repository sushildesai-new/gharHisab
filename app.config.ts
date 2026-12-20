import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Adds native Google sign-in only when its client IDs are set (see .env.example), so builds
 * without Google credentials keep working. The rest of the config lives in app.json.
 *
 * EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID looks like "1234-abcd.apps.googleusercontent.com"; its
 * reversed form is the iOS URL scheme the plugin needs.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const plugins = [...(config.plugins ?? [])];
  if (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) {
    plugins.push(
      iosClientId
        ? [
            '@react-native-google-signin/google-signin',
            { iosUrlScheme: `com.googleusercontent.apps.${iosClientId.replace('.apps.googleusercontent.com', '')}` },
          ]
        : '@react-native-google-signin/google-signin',
    );
  }
  return { ...config, name: config.name ?? 'GharHisab', slug: config.slug ?? 'gharhisab', plugins };
};
