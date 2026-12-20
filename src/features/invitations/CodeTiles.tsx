import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, fonts, palette, radius, space } from '@/theme/tokens';

import { cleanInviteCode, INVITE_CODE_LENGTH } from './api';

/** The invite code as six letter tiles that share the row's width (they never overflow). */
export function CodeTiles({ code }: { code: string | null | undefined }) {
  const chars = (code ?? '').padEnd(INVITE_CODE_LENGTH, ' ').slice(0, INVITE_CODE_LENGTH).split('');
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={code ? code.split('').join(' ') : undefined}
    >
      {chars.map((ch, i) => (
        <View key={i} style={[styles.tile, i === 2 && styles.gapAfter]}>
          <Text style={styles.tileText} maxFontSizeMultiplier={1.2}>
            {ch.trim() ? ch : '·'}
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Six boxes the helper types the code into (one hidden input underneath, so paste and the
 * keyboard work normally). The next box to fill has a marigold ring.
 */
export function CodeBoxes({
  value,
  onChange,
  onSubmit,
  autoFocus,
  error,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  autoFocus?: boolean;
  error?: boolean;
  label: string;
}) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(!!autoFocus);
  const chars = value.split('');
  return (
    <Pressable onPress={() => input.current?.focus()} importantForAccessibility="no">
      <View style={styles.row}>
        {Array.from({ length: INVITE_CODE_LENGTH }, (_, i) => {
          const active = focused && i === Math.min(chars.length, INVITE_CODE_LENGTH - 1);
          return (
            <View
              key={i}
              style={[
                styles.box,
                i === 2 && styles.gapAfter,
                chars[i] ? styles.boxFilled : null,
                active && styles.boxActive,
                error && styles.boxError,
              ]}
            >
              {chars[i] ? (
                <Text style={styles.boxText} maxFontSizeMultiplier={1.2}>
                  {chars[i]}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(v) => onChange(cleanInviteCode(v).slice(0, INVITE_CODE_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        autoFocus={autoFocus}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="go"
        maxLength={8}
        accessibilityLabel={label}
        caretHidden
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: space.xs + 2, width: '100%' },
  gapAfter: { marginRight: space.sm },
  tile: {
    flex: 1,
    maxWidth: 46,
    aspectRatio: 0.8,
    borderRadius: radius.md,
    backgroundColor: palette.indigo,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: palette.indigoPressed,
  },
  tileText: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 30, color: colors.onPrimary },
  box: {
    flex: 1,
    maxWidth: 48,
    aspectRatio: 0.8,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: { backgroundColor: colors.surface, borderColor: colors.primary },
  boxActive: { borderColor: palette.marigold, backgroundColor: colors.surface },
  boxError: { borderColor: colors.danger },
  boxText: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 30, color: colors.text },
  hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
