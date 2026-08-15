import { useState } from 'react';

import { authClient, type AuthSession } from '@/features/auth/services/auth-client';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthSessionState = {
  session: AuthSession | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
};

export function useAuthSession(): AuthSessionState {
  const { data, isPending, refetch } = authClient.useSession();
  const [hasResolved, setHasResolved] = useState(false);

  if (!isPending && !hasResolved) {
    setHasResolved(true);
  }

  const status: AuthStatus = !hasResolved ? 'loading' : data ? 'authenticated' : 'unauthenticated';

  const refreshSession = async () => {
    await refetch();
  };

  return { session: data ?? null, status, refreshSession };
}
