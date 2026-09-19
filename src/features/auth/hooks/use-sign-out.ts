import { Alert } from 'react-native';

import { signOut } from '@/features/auth/services/apis';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useSignOut(beforeSignOut: () => Promise<void>) {
  return function confirmSignOut(): void {
    Alert.alert('Sair da conta?', 'Você poderá entrar novamente a qualquer momento.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void beforeSignOut()
            .then(signOut)
            .catch((error: unknown) =>
              Alert.alert(
                'Não foi possível sair',
                error instanceof Error ? error.message : getApiErrorMessage(error),
              ),
            );
        },
      },
    ]);
  };
}
