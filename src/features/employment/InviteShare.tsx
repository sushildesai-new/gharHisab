import { Share } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui';
import { formatPhone } from '@/lib/phone';

/**
 * Lets the owner send the invitation text through WhatsApp/SMS from their own phone.
 * It holds no secret: the helper is linked only after verifying this phone number by OTP
 * and accepting in the app.
 */
export function InviteShareButton({
  name,
  phone,
  variant = 'secondary',
}: {
  name: string;
  phone: string;
  variant?: 'primary' | 'secondary';
}) {
  const { t } = useTranslation();
  return (
    <Button
      label={t('employment.shareInvite')}
      variant={variant}
      onPress={() =>
        Share.share({ message: t('employment.shareMessage', { name, phone: formatPhone(phone) }) })
      }
    />
  );
}
