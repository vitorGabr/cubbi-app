import { describe, expect, it } from 'bun:test';

import type { AuthSession } from '@/features/auth/services/auth-client';
import { authPhase, isSignedIn, phaseEntryHref } from '@/features/auth/services/auth-phase';

function sessionNamed(name: string): AuthSession {
  return { user: { name } } as AuthSession;
}

describe('fase de autenticação', () => {
  it('segura a navegação enquanto a sessão carrega', () => {
    expect(authPhase('loading', null)).toBe('booting');
    expect(phaseEntryHref('booting', true)).toBeUndefined();
  });

  it('manda quem saiu para as boas-vindas só na primeira vez', () => {
    expect(authPhase('unauthenticated', null)).toBe('signed-out');
    expect(phaseEntryHref('signed-out', false)).toBe('/welcome');
    expect(phaseEntryHref('signed-out', true)).toBe('/sign-in');
  });

  it('pede o nome antes de liberar o app', () => {
    expect(authPhase('authenticated', sessionNamed(''))).toBe('onboarding');
    expect(phaseEntryHref('onboarding', true)).toBe('/name');
  });

  it('libera o app para quem já tem nome', () => {
    expect(authPhase('authenticated', sessionNamed('Ana'))).toBe('signed-in');
    expect(phaseEntryHref('signed-in', true)).toBe('/');
  });

  it('considera autenticado quem está no onboarding ou no app', () => {
    expect(isSignedIn('onboarding')).toBeTrue();
    expect(isSignedIn('signed-in')).toBeTrue();
    expect(isSignedIn('signed-out')).toBeFalse();
    expect(isSignedIn('booting')).toBeFalse();
  });
});
