import { Redirect, router } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { MoneySummary } from '@/components/shared/MoneySummary';
import {
  AppHeader,
  Button,
  Card,
  ConfirmSheet,
  EmptyState,
  Input,
  ListRow,
  Screen,
  StatusPill,
  Text,
  type PillKind,
} from '@/components/ui';
import { sampleSummary } from '@/dev/sampleData';
import { explainLine } from '@/features/salary/explain';
import { space } from '@/theme/tokens';

const pills: PillKind[] = [
  'working',
  'weekly_off',
  'absent',
  'under_review',
  'leave',
  'owner_day_off',
  'paid',
  'pending',
];

/** Development-only preview of the design system. Uses mock data. */
export default function ComponentsPreview() {
  const { t } = useTranslation();
  const [sheet, setSheet] = useState(false);
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen>
      <AppHeader
        title={t('dev.componentsTitle')}
        context="Lakshmi · Cooking · July 2027"
        onBack={() => router.back()}
      />

      <MoneySummary summary={sampleSummary} />

      <Card>
        <Text variant="subtitle">How this was calculated</Text>
        {sampleSummary.explanation.map((line, i) => (
          <Text key={i} variant="body" muted>
            {explainLine(t, line)}
          </Text>
        ))}
      </Card>

      <View style={styles.pills}>
        {pills.map((k) => (
          <StatusPill key={k} kind={k} label={t(`status.${k}`)} />
        ))}
      </View>

      <Card>
        <ListRow
          title="Lakshmi"
          subtitle="Cooking · ₹5,000 / month"
          trailing={<StatusPill kind="pending" label={t('status.pending')} />}
          onPress={() => {}}
        />
        <ListRow
          title="Mon, 6 Jul"
          subtitle="Marked by you"
          trailing={<StatusPill kind="absent" label={t('status.absent')} />}
        />
      </Card>

      <Input
        label="Phone number"
        prefix="+91"
        keyboardType="phone-pad"
        placeholder="98765 43210"
        hint="We'll send a code to this number"
      />
      <Input label="Monthly salary" prefix="₹" keyboardType="decimal-pad" error="Enter an amount" />

      <View style={styles.buttons}>
        <Button label="Mark absent" onPress={() => setSheet(true)} />
        <Button label="Request leave" variant="secondary" />
        <Button label="Record payment" variant="tertiary" />
        <Button label="End employment" variant="danger" />
        <Button label="Saving" loading />
        <Button label="Disabled" disabled />
      </View>

      <Card>
        <EmptyState icon={Users} title={t('empty.noHelpersTitle')} body={t('empty.noHelpersBody')} />
      </Card>

      <ConfirmSheet
        visible={sheet}
        title="Mark Mon, 6 Jul as absent?"
        body="Lakshmi will be told. ₹161.29 will be taken off this month unless they raise a concern."
        confirmLabel="Mark absent"
        cancelLabel={t('common.cancel')}
        onConfirm={() => setSheet(false)}
        onCancel={() => setSheet(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  buttons: { gap: space.md },
});
