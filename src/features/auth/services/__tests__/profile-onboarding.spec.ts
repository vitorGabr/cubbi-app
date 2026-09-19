import { describe, expect, it } from 'bun:test';

import type { AuthSession } from '@/features/auth/services/auth-client';
import { needsProfileOnboarding } from '@/features/auth/services/profile-onboarding';

function sessionNamed(name: string): AuthSession {
  return { user: { name } } as AuthSession;
}

describe('onboarding de perfil', () => {
  it('pede o nome de quem entrou sem um', () => {
    expect(needsProfileOnboarding(sessionNamed(''))).toBeTrue();
    expect(needsProfileOnboarding(sessionNamed('  '))).toBeTrue();
  });

  it('libera quem já tem nome ou não está autenticado', () => {
    expect(needsProfileOnboarding(sessionNamed('Ana'))).toBeFalse();
    expect(needsProfileOnboarding(null)).toBeFalse();
  });
});
