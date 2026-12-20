import { StyleSheet, View } from 'react-native';

import { avatarTones, fonts, radius } from '@/theme/tokens';

import { Text } from './Text';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Initials in a warm circle. The colour comes from the name, so a person always gets the same one. */
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const tone = avatarTones[hash % avatarTones.length];
  return (
    <View
      style={[styles.circle, { width: size, height: size, backgroundColor: tone.bg }]}
      aria-hidden
    >
      <Text style={{ fontFamily: fonts.displayBold, fontSize: size * 0.4, lineHeight: size * 0.52, color: tone.fg }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
