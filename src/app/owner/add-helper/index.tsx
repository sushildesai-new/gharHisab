import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppHeader, Button, Chip, Input, Screen, Text } from '@/components/ui';
import type { WorkType } from '@/features/employment/api';
import { useAddHelperDraft } from '@/features/employment/draft';
import { WORK_TYPES } from '@/features/employment/format';
import { normalizeIndianMobile } from '@/lib/phone';
import { colors, space } from '@/theme/tokens';

/** Add helper, step 1 of 3: who and what work. */
export default function AddHelperStep1() {
  const { t } = useTranslation();
  const { update, reset } = useAddHelperDraft();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [workType, setWorkType] = useState<WorkType>();
  const [other, setOther] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Each time the flow opens it starts empty (going back from step 2 keeps this screen mounted).
  useEffect(() => {
    reset();
  }, [reset]);

  const next = () => {
    const e: Record<string, string> = {};
    const normalized = phone.trim() ? normalizeIndianMobile(phone) : null;
    if (!name.trim()) e.name = t('errors.invalid_name');
    if (phone.trim() && !normalized) e.phone = t('errors.invalid_phone');
    if (!workType) e.workType = t('addHelper.workTypeInvalid');
    if (workType === 'other' && !other.trim()) e.other = t('errors.work_type_other_required');
    setErrors(e);
    if (Object.keys(e).length > 0 || !workType) return;
    update({ helperName: name.trim(), helperPhone: normalized, workType, workTypeOther: other.trim() });
    router.push('/owner/add-helper/terms');
  };

  return (
    <Screen footer={<Button label={t('common.continue')} onPress={next} />}>
      <AppHeader
        title={t('addHelper.title')}
        context={t('addHelper.step', { current: 1, total: 3 })}
        onBack={() => router.back()}
        backLabel={t('common.back')}
      />
      <Input
        label={t('addHelper.nameLabel')}
        placeholder={t('addHelper.namePlaceholder')}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        maxLength={80}
        error={errors.name}
      />
      <Input
        label={t('addHelper.phoneLabel')}
        hint={t('addHelper.phoneHint')}
        prefix="+91"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        maxLength={14}
        placeholder="98765 43210"
        error={errors.phone}
      />
      <View style={styles.group}>
        <Text variant="label">{t('addHelper.workTypeLabel')}</Text>
        <View style={styles.chips}>
          {WORK_TYPES.map((wt) => (
            <Chip
              key={wt}
              label={t(`workType.${wt}`)}
              selected={workType === wt}
              onPress={() => setWorkType(wt)}
            />
          ))}
        </View>
        {errors.workType ? (
          <Text variant="caption" color={colors.danger}>
            {errors.workType}
          </Text>
        ) : null}
      </View>
      {workType === 'other' ? (
        <Input
          label={t('addHelper.workTypeOtherLabel')}
          value={other}
          onChangeText={setOther}
          maxLength={60}
          error={errors.other}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
