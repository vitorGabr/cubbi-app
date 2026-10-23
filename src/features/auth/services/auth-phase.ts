import type { Href } from 'expo-router';

import type { AuthSession } from '@/features/auth/services/auth-client';
import { needsProfileOnboarding } from '@/features/auth/services/profile-onboarding';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export type AuthPhase = 'booting' | 'signed-out' | 'onboarding' | 'signed-in';

export function authPhase(status: AuthStatus, session: AuthSession | null): AuthPhase {
  if (status === 'loading') return 'booting';
  if (!session) return 'signed-out';
  return needsProfileOnboarding(session) ? 'onboarding' : 'signed-in';
}

export function isSignedIn(phase: AuthPhase): boolean {
  return phase === 'onboarding' || phase === 'signed-in';
}

export function phaseEntryHref(phase: AuthPhase, seenWelcome: boolean): Href | undefined {
  if (phase === 'booting') return undefined;
  if (phase === 'signed-out') return seenWelcome ? '/sign-in' : '/welcome';
  return phase === 'onboarding' ? '/name' : '/';
}
