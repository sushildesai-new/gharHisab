import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Loading, LoadError } from '@/components/ui';
import { useAuthStatus } from '@/features/auth/api';

/** Entry point: sends the user to the right place for where they are in sign-in. */
export default function Index() {
  const { t } = useTranslation();
  const { status, profile, retry } = useAuthStatus();

  switch (status) {
    case 'loading':
      return <Loading />;
    case 'error':
      return <LoadError message={t('errors.loadFailed')} retryLabel={t('common.retry')} onRetry={retry} />;
    case 'signedOut':
      return <Redirect href="/welcome" />;
    case 'needsName':
      return <Redirect href="/onboarding/name" />;
    case 'needsRole':
      return <Redirect href="/onboarding/role" />;
    case 'ready':
      return <Redirect href={profile?.default_view === 'helper' ? '/helper' : '/owner'} />;
  }
}
