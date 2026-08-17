import { useRef } from 'react';

import { authClient, type AuthSession } from '@/features/auth/services/auth-client';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthSessionState = {
  session: AuthSession | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
};

export function useAuthSession(): AuthSessionState {
  const { data, isPending, refetch } = authClient.useSession();
  // `useSession` volta a `isPending` a cada revalidação (login e logout chamam
  // `refreshSession`). Sem segurar o último status resolvido, a navegação ficava
  // sem grupo ativo durante a ida e vinda e pintava uma tela vazia.
  const resolvedStatus = useRef<AuthStatus>('loading');

  const status: AuthStatus = data
    ? 'authenticated'
    : isPending
      ? resolvedStatus.current
      : 'unauthenticated';

  resolvedStatus.current = status;

  async function refreshSession(): Promise<void> {
    await refetch();
  }

  return { session: data ?? null, status, refreshSession };
}
