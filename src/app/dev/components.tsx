import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { EmptyActivityArt, EmptyHelpersArt, EmptyHousesArt, WelcomeScene } from '@/components/art';
import { celebrate, Skeleton } from '@/components/motion';
import { MoneySummary } from '@/components/shared/MoneySummary';
import {
  AmountField,
  AppHeader,
  Avatar,
  Chip,
  MoneyText,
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
import { GardenTeaser } from '@/features/garden/GardenTeaser';
import { CodeBoxes, CodeTiles } from '@/features/invitations/CodeTiles';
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
  const [code, setCode] = useState('AB3');
  const [amount, setAmount] = useState('4833');
  const [chip, setChip] = useState(true);
  const [tilesCode, setTilesCode] = useState('K7QM2P');
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen>
      <AppHeader
        title={t('dev.componentsTitle')}
        context="Lakshmi · Cooking · July 2027"
        onBack={() => router.back()}
      />

      <Card variant="hero">
        <Text variant="label" muted>
          Still to pay for December
        </Text>
        <MoneyText paise={483300} hidePaiseIfWhole={false} />
        <Text variant="caption" muted>
          Hero card: indigo, dot pattern, text turns light by itself
        </Text>
      </Card>

      <View style={styles.pills}>
        <Avatar name="Lakshmi" />
        <Avatar name="Asha Rao" />
        <Avatar name="Meena" />
        <Avatar name="Suresh K" />
      </View>

      <GardenTeaser />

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

      <AmountField label="Amount" value={amount} onChangeText={setAmount} hint="Still to pay: ₹4,833" />

      <Card>
        <CodeTiles code={tilesCode} />
        <Button
          label="Flip to a new code"
          variant="tertiary"
          onPress={() => setTilesCode(tilesCode === 'K7QM2P' ? 'HN4R8D' : 'K7QM2P')}
        />
        <CodeBoxes label="Invite code" value={code} onChange={setCode} onSubmit={() => {}} />
      </Card>

      <View style={styles.pills}>
        <Chip label="Cooking" selected={chip} onPress={() => setChip(!chip)} />
        <Chip label="Cleaning" selected={!chip} onPress={() => setChip(!chip)} />
      </View>

      <Card>
        <Skeleton width="50%" />
        <Skeleton height={60} />
      </Card>

      <View style={styles.buttons}>
        <Button
          label="Celebrate: payment saved"
          variant="celebrate"
          onPress={() => celebrate({ title: 'Payment saved', body: '₹4,833 to Lakshmi' })}
        />
        <Button
          label="Celebrate: month settled (petals)"
          variant="secondary"
          onPress={() => celebrate({ title: 'November settled', body: 'All paid and closed.', petals: true })}
        />
      </View>

      <Card style={styles.art}>
        <WelcomeScene width={220} />
        <View style={styles.pills}>
          <EmptyHelpersArt size={96} />
          <EmptyHousesArt size={96} />
          <EmptyActivityArt size={96} />
        </View>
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
        <Button label="Pay now" variant="celebrate" />
        <Button label="Request leave" variant="secondary" />
        <Button label="Record payment" variant="tertiary" />
        <Button label="End employment" variant="danger" />
        <Button label="Saving" loading />
        <Button label="Disabled" disabled />
      </View>

      <Card>
        <EmptyState art={<EmptyHelpersArt />} title={t('empty.noHelpersTitle')} body={t('empty.noHelpersBody')} />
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
  art: { alignItems: 'center' },
});
