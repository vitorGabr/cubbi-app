import { useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

import { signOut } from '@/features/auth/services/apis';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useSignOut(beforeSignOut: () => Promise<void>) {
  const queryClient = useQueryClient();

  return function confirmSignOut(): void {
    Alert.alert('Sair da conta?', 'Você poderá entrar novamente a qualquer momento.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void beforeSignOut()
            .then(() => signOut())
            .then(() => queryClient.clear())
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
