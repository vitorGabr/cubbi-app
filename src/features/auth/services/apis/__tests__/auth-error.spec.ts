import { describe, expect, it } from 'bun:test';

import { authErrorMessage } from '@/features/auth/services/apis/auth-error';

describe('mensagens de erro de autenticação', () => {
  it('explica quando o código está incorreto ou expirado', () => {
    expect(authErrorMessage({ message: 'Invalid OTP', code: 'INVALID_OTP' })).toBe(
      'Código incorreto. Confira o e-mail e tente de novo.',
    );
    expect(authErrorMessage({ message: 'OTP expired', code: 'OTP_EXPIRED' })).toBe(
      'Este código expirou. Peça um novo para continuar.',
    );
  });

  it('avisa quando o limite de pedidos foi atingido', () => {
    expect(authErrorMessage({ message: 'Too many requests', status: 429 })).toBe(
      'Muitos pedidos em pouco tempo. Aguarde um instante e tente de novo.',
    );
  });

  it('usa uma mensagem genérica quando o servidor não explica a falha', () => {
    expect(authErrorMessage({})).toBe('Não foi possível autenticar. Tente novamente.');
  });
});
