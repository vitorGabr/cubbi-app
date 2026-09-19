import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { authClient, type AuthSession } from '@/features/auth/services/auth-client';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthSessionState = {
  session: AuthSession | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
};

export function useAuthSession(): AuthSessionState {
  const { data, isPending, refetch } = authClient.useSession();
  const [hasResolvedInitialSession, setHasResolvedInitialSession] = useState(!isPending);

  if (!isPending && !hasResolvedInitialSession) {
    setHasResolvedInitialSession(true);
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refetch();
      }
    });

    return () => subscription.remove();
  }, [refetch]);

  const isInitialLoad = isPending && !hasResolvedInitialSession;
  const status: AuthStatus = data ? 'authenticated' : isInitialLoad ? 'loading' : 'unauthenticated';

  async function refreshSession(): Promise<void> {
    await refetch();
  }

  return { session: data ?? null, status, refreshSession };
}
