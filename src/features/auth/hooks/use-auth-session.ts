import { useState } from 'react';

import { authClient, type AuthSession } from '@/features/auth/services/auth-client';
import type { AuthStatus } from '@/features/auth/services/auth-phase';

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

  const isInitialLoad = isPending && !hasResolvedInitialSession;
  const status: AuthStatus = data ? 'authenticated' : isInitialLoad ? 'loading' : 'unauthenticated';

  async function refreshSession(): Promise<void> {
    await refetch();
  }

  return { session: data ?? null, status, refreshSession };
}
