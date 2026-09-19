import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

/**
 * Descarta o cache do React Query quando o usuário autenticado muda, para que
 * dados de uma conta anterior (perfil, ambientes, assinatura) não apareçam
 * para quem entrou depois de uma sessão expirada ou de uma troca de conta.
 */
export function useClearCacheOnUserChange(userId: string | null | undefined): void {
  const queryClient = useQueryClient();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (userId === undefined) {
      return;
    }

    const previous = previousUserId.current;
    previousUserId.current = userId;

    if (previous !== undefined && previous !== userId) {
      queryClient.clear();
    }
  }, [queryClient, userId]);
}
