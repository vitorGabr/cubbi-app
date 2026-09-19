import type { AuthSession } from '@/features/auth/services/auth-client';

export function needsProfileOnboarding(session: AuthSession | null): boolean {
  return session !== null && session.user.name.trim().length === 0;
}
