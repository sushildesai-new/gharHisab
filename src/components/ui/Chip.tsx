import { Check } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { PressableScale, tapHaptic } from '@/components/motion';
import { colors, radius, sizes, space } from '@/theme/tokens';

import { Text } from './Text';

/** A selectable option (work type, weekly off day, start date…). Selected = filled + tick, not colour alone. */
export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      haptic={false}
      scaleTo={0.94}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      style={[styles.chip, selected ? styles.selected : styles.unselected]}
    >
      {selected ? <Check size={16} strokeWidth={2.5} color={colors.onPrimary} /> : null}
      <Text variant="label" color={selected ? colors.onPrimary : colors.text}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: sizes.minTouch - 4,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  unselected: { backgroundColor: colors.surface, borderColor: colors.border },
});
