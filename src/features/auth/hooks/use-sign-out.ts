import { useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signOut } from '@/features/auth/services/apis';
import { getApiErrorMessage } from '@/shared/services/api-error';

/** Confirmação + logout + limpeza do cache. O `Stack.Protected` da raiz troca para o login sozinho. */
export function useSignOut() {
  const queryClient = useQueryClient();
  const { refreshSession } = useAuthSession();

  return function confirmSignOut(): void {
    Alert.alert('Sair da conta?', 'Você poderá entrar novamente a qualquer momento.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void signOut()
            .then(async () => {
              queryClient.clear();
              await refreshSession();
            })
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
