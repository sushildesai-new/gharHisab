import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, sizes, space } from '@/theme/tokens';

/** Space kept between the focused field and the top of the keyboard (room for its label too). */
const FIELD_MARGIN = 96;

/**
 * When the keyboard opens, scroll so the focused field sits fully above it.
 * Expo apps are edge-to-edge on Android, so the window does not resize for the keyboard by
 * itself: KeyboardAvoidingView (behavior "padding" on both platforms) shrinks the screen, and
 * this moves the field into the part that is still visible.
 */
function useKeepFocusedFieldVisible(
  scroll: React.RefObject<ComponentRef<typeof ScrollView> | null>,
  visibleHeight: React.RefObject<number>,
) {
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      const field = TextInput.State.currentlyFocusedInput();
      const view = scroll.current;
      if (!field || !view) return;
      const inner = view.getInnerViewRef();
      if (!inner) return;
      field.measureLayout(
        inner,
        (_x, y, _w, h) => {
          view.scrollTo({ y: Math.max(0, y + h + FIELD_MARGIN - visibleHeight.current), animated: true });
        },
        () => {},
      );
    });
    return () => sub.remove();
  }, [scroll, visibleHeight]);
}

/**
 * Standard screen: safe area, warm background, scrollable content and an optional
 * footer pinned to the bottom (where the screen's one primary action goes).
 */
export function Screen({
  children,
  footer,
  scroll = true,
  edges = ['top', 'bottom'],
}: {
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const visibleHeight = useRef(0);
  useKeepFocusedFieldVisible(scrollRef, visibleHeight);
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            onLayout={(e) => {
              visibleHeight.current = e.nativeEvent.layout.height;
            }}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.content]}>{children}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: sizes.screenPadding, gap: space.xl, flexGrow: 1 },
  footer: { paddingHorizontal: sizes.screenPadding, paddingVertical: space.md, gap: space.sm },
});
