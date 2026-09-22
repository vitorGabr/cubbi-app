import { describe, expect, it } from 'bun:test';

import { authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { t } from '@/shared/i18n/translate';

describe('mensagens de erro de autenticação', () => {
  it('explica quando o código está incorreto ou expirado', () => {
    expect(authErrorMessage({ message: 'Invalid OTP', code: 'INVALID_OTP' })).toBe(
      t('auth:errors.invalidOtp'),
    );
    expect(authErrorMessage({ message: 'OTP expired', code: 'OTP_EXPIRED' })).toBe(
      t('auth:errors.otpExpired'),
    );
  });

  it('usa a mensagem de validação para e-mail inválido', () => {
    expect(authErrorMessage({ message: 'Invalid email', code: 'INVALID_EMAIL' })).toBe(
      t('auth:validation.invalidEmail'),
    );
  });

  it('avisa quando o limite de pedidos foi atingido', () => {
    expect(authErrorMessage({ message: 'Too many requests', status: 429 })).toBe(
      t('auth:errors.tooManyRequests'),
    );
  });

  it('usa uma mensagem genérica quando o servidor não explica a falha', () => {
    expect(authErrorMessage({})).toBe(t('auth:errors.generic'));
  });
});
