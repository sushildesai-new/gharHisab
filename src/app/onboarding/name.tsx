import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader, Button, Input, Screen, Text } from '@/components/ui';
import { useUpdateProfile } from '@/features/auth/api';
import { errorMessage } from '@/lib/errors';
import { normalizeIndianMobile } from '@/lib/phone';

export default function NameScreen() {
  const { t } = useTranslation();
  const update = useUpdateProfile();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  const submit = () => {
    const trimmed = name.trim();
    const mobile = phone.trim() ? normalizeIndianMobile(phone) : null;
    const next = {
      name: trimmed ? undefined : t('onboarding.nameInvalid'),
      phone: phone.trim() && !mobile ? t('errors.invalid_phone') : undefined,
    };
    setErrors(next);
    if (next.name || next.phone) return;
    update.mutate(
      { full_name: trimmed, ...(mobile ? { phone: mobile } : {}) },
      {
        onSuccess: () => router.replace('/'),
        onError: (e) => setErrors({ name: errorMessage(t, e) }),
      },
    );
  };

  return (
    <Screen footer={<Button label={t('common.continue')} loading={update.isPending} onPress={submit} />}>
      <AppHeader title={t('onboarding.nameTitle')} />
      <Text variant="body" muted>
        {t('onboarding.nameBody')}
      </Text>
      <Input
        label={t('onboarding.nameLabel')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
        }}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        maxLength={80}
        error={errors.name}
        autoFocus
      />
      <Input
        label={t('onboarding.phoneLabel')}
        hint={t('onboarding.phoneHint')}
        prefix="+91"
        value={phone}
        onChangeText={(v) => {
          setPhone(v);
          if (errors.phone) setErrors((x) => ({ ...x, phone: undefined }));
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={14}
        placeholder="98765 43210"
        error={errors.phone}
        onSubmitEditing={submit}
      />
    </Screen>
  );
}
