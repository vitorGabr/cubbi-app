import { useCallback, useState } from 'react';

import { authClient, type AuthSession } from '@/features/auth/services/auth-client';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthSessionState = {
  session: AuthSession | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
};

/**
 * O `useSession` do better-auth já é um átomo global (nanostores) criado junto
 * com o client, então não há provider: todos os consumidores compartilham o
 * mesmo estado e a mesma requisição.
 */
export function useAuthSession(): AuthSessionState {
  const { data, isPending, refetch } = authClient.useSession();

  // Com sessão ativa o better-auth mantém `data` e não volta para `isPending`
  // durante a revalidação. Já deslogado (`data === null`) cada revalidação —
  // ex.: ao voltar do background — reabre o estado pendente, o que devolveria o
  // status para 'loading' e desmontaria o Stack no meio do fluxo de login.
  const [hasResolved, setHasResolved] = useState(false);

  if (!isPending && !hasResolved) {
    setHasResolved(true);
  }

  const status: AuthStatus = !hasResolved
    ? 'loading'
    : data
      ? 'authenticated'
      : 'unauthenticated';

  const refreshSession = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return { session: data ?? null, status, refreshSession };
}
