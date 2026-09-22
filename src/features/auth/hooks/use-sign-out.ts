import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';

import { signOut } from '@/features/auth/services/apis';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useSignOut(beforeSignOut: () => Promise<void>) {
  const { t } = useTranslation(['auth', 'common']);

  return function confirmSignOut(): void {
    Alert.alert(t('auth:signOut.title'), t('auth:signOut.body'), [
      { text: t('common:cancel'), style: 'cancel' },
      {
        text: t('auth:signOut.confirm'),
        style: 'destructive',
        onPress: () => {
          void beforeSignOut()
            .then(signOut)
            .catch((error: unknown) =>
              Alert.alert(
                t('auth:signOut.errorTitle'),
                error instanceof Error ? error.message : getApiErrorMessage(error),
              ),
            );
        },
      },
    ]);
  };
}
