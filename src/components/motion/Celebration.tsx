import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { create } from 'zustand';

import { Text } from '@/components/ui/Text';
import { colors, radius, shadow, space } from '@/theme/tokens';

import { PetalBurst } from './PetalBurst';
import { SuccessCheck } from './SuccessCheck';

interface CelebrationState {
  current: { id: number; title: string; body?: string; petals: boolean } | null;
  show: (c: { title: string; body?: string; petals?: boolean }) => void;
  hide: () => void;
}

const useCelebration = create<CelebrationState>((set) => ({
  current: null,
  show: ({ title, body, petals = false }) => set({ current: { id: Date.now(), title, body, petals } }),
  hide: () => set({ current: null }),
}));

/**
 * Show a short success moment from anywhere: a check that draws itself, a line of text and,
 * for big moments, a burst of marigold petals. It closes by itself; a tap closes it sooner.
 */
export function celebrate(c: { title: string; body?: string; petals?: boolean }) {
  useCelebration.getState().show(c);
  AccessibilityInfo.announceForAccessibility([c.title, c.body].filter(Boolean).join('. '));
}

const SHOW_MS = 1900;

/** Mounted once at the app root. */
export function CelebrationHost() {
  const current = useCelebration((s) => s.current);
  const hide = useCelebration((s) => s.hide);

  useEffect(() => {
    if (!current) return;
    const id = setTimeout(hide, SHOW_MS);
    return () => clearTimeout(id);
  }, [current, hide]);

  if (!current) return null;
  return (
    <Animated.View
      key={current.id}
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(220)}
      style={styles.overlay}
      pointerEvents="box-none"
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={hide} accessibilityLabel={current.title} />
      <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.card} pointerEvents="none">
        {current.petals ? <PetalBurst distance={150} /> : null}
        <SuccessCheck />
        <View style={styles.text}>
          <Text variant="title" align="center">
            {current.title}
          </Text>
          {current.body ? (
            <Text variant="body" muted align="center">
              {current.body}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(251, 246, 238, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  card: {
    minWidth: 240,
    maxWidth: 320,
    alignItems: 'center',
    gap: space.md,
    padding: space.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.lifted,
  },
  text: { gap: space.xs, alignItems: 'center' },
});
