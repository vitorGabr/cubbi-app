import type { Href } from 'expo-router';
import { useEffect } from 'react';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import {
  type AuthPhase,
  authPhase,
  isSignedIn,
  phaseEntryHref,
} from '@/features/auth/services/auth-phase';
import { hasSeenWelcome, markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';

type AuthGate = {
  phase: AuthPhase;
  userId: string | null | undefined;
  entryHref: Href | undefined;
};

export function useAuthGate(): AuthGate {
  const { session, status } = useAuthSession();
  const phase = authPhase(status, session);

  useEffect(() => {
    if (isSignedIn(phase)) {
      markWelcomeAsSeen();
    }
  }, [phase]);

  return {
    phase,
    userId: phase === 'booting' ? undefined : (session?.user.id ?? null),
    entryHref: phaseEntryHref(phase, phase === 'signed-out' && hasSeenWelcome()),
  };
}
