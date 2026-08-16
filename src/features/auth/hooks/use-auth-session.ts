import { authClient, type AuthSession } from '@/features/auth/services/auth-client';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthSessionState = {
  session: AuthSession | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
};

export function useAuthSession(): AuthSessionState {
  const { data, isPending, refetch } = authClient.useSession();

  // O Better Auth preserva `data` durante uma atualização. Assim, apenas a
  // primeira carga sem sessão precisa bloquear a navegação.
  const status: AuthStatus = data ? 'authenticated' : isPending ? 'loading' : 'unauthenticated';

  async function refreshSession(): Promise<void> {
    await refetch();
  }

  return { session: data ?? null, status, refreshSession };
}
