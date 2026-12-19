import { StyleSheet, View } from 'react-native';

import { space } from '@/theme/tokens';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { Text } from './Text';

/** Bottom sheet that asks before a consequential action (mark absent, record payment…). */
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  destructive,
  loading,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Sheet visible={visible} onClose={onCancel} closeLabel={cancelLabel}>
      <Text variant="title">{title}</Text>
      {body ? (
        <Text variant="body" muted>
          {body}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button
          label={confirmLabel}
          variant={destructive ? 'danger' : 'primary'}
          loading={loading}
          onPress={onConfirm}
        />
        <Button label={cancelLabel} variant="tertiary" onPress={onCancel} disabled={loading} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space.sm, marginTop: space.md },
});
