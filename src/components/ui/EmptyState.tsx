import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Appear } from '@/components/motion';
import { colors, radius, space } from '@/theme/tokens';

import { Button } from './Button';
import { Text } from './Text';

/** An empty screen or list: an illustration (or icon), a short title, a line of help and maybe an action. */
export function EmptyState({
  icon: Icon,
  art,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: LucideIcon;
  art?: ReactNode;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Appear style={styles.wrap}>
      {art ? (
        <View style={styles.art}>{art}</View>
      ) : Icon ? (
        <View style={styles.iconWrap}>
          <Icon size={28} strokeWidth={1.75} color={colors.primary} />
        </View>
      ) : null}
      <Text variant="subtitle" align="center">
        {title}
      </Text>
      <Text variant="body" muted align="center" style={styles.body}>
        {body}
      </Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </Appear>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl, paddingHorizontal: space.lg },
  art: { marginBottom: space.sm },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  body: { maxWidth: 320 },
  action: { alignSelf: 'stretch', marginTop: space.lg },
});
