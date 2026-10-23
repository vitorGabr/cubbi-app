import { authClient } from '@/features/auth/services/auth-client';
import { needsProfileOnboarding } from '@/features/auth/services/profile-onboarding';

export function hasAppAccess(): boolean {
  const session = authClient.$store.atoms.session.get().data;
  return session !== null && !needsProfileOnboarding(session);
}
