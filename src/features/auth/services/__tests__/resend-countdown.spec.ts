import { describe, expect, it } from 'bun:test';

import { formatCountdown, secondsUntilResend } from '@/features/auth/services/resend-countdown';

describe('contagem para reenviar o e-mail', () => {
  it('conta os segundos restantes a partir do envio', () => {
    expect(secondsUntilResend(0, 0)).toBe(60);
    expect(secondsUntilResend(0, 18_400)).toBe(42);
    expect(secondsUntilResend(0, 90_000)).toBe(0);
  });

  it('formata como minutos e segundos', () => {
    expect(formatCountdown(42)).toBe('0:42');
    expect(formatCountdown(60)).toBe('1:00');
  });
});
